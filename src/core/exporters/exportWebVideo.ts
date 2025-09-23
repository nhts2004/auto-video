import { DEFAULT_TIMELINE_DURATION_MS } from '../constants'
import { Project, Track, ImageClip, TextClip, AudioClip } from '../projectSchema'

type ProgressCallback = (progress: number) => void

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const loadImage = (src: string): Promise<HTMLImageElement> => {
  const cacheKey = `image:${src}`
  const cache = (loadImage as unknown as { cache?: Map<string, HTMLImageElement> }).cache || new Map<string, HTMLImageElement>()
  ;(loadImage as unknown as { cache?: Map<string, HTMLImageElement> }).cache = cache

  if (cache.has(cacheKey)) {
    const cached = cache.get(cacheKey)
    if (cached) return Promise.resolve(cached)
  }

  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      cache.set(cacheKey, image)
      resolve(image)
    }
    image.onerror = (error) => reject(error)
    image.src = src
  })
}

const applyBaseTransform = (ctx: CanvasRenderingContext2D, project: Project) => {
  const scaleX = project.output.width / project.baseWidth
  const scaleY = project.output.height / project.baseHeight
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0)
}

const drawImageClip = async (
  ctx: CanvasRenderingContext2D,
  project: Project,
  clip: ImageClip,
) => {
  const image = await loadImage(clip.src)
  ctx.save()
  applyBaseTransform(ctx, project)
  const [a, b, c, d, tx, ty] = clip.transform.matrix
  ctx.transform(a, b, c, d, tx, ty)
  ctx.drawImage(image, 0, 0, clip.width, clip.height)
  ctx.restore()
}

const drawTextClip = (
  ctx: CanvasRenderingContext2D,
  project: Project,
  clip: TextClip,
) => {
  ctx.save()
  applyBaseTransform(ctx, project)
  const [a, b, c, d, tx, ty] = clip.transform.matrix
  ctx.transform(a, b, c, d, tx, ty)

  const { style } = clip
  ctx.fillStyle = style.color
  ctx.textBaseline = 'top'
  ctx.shadowColor = style.shadow.color
  ctx.shadowBlur = style.shadow.blur
  ctx.shadowOffsetX = style.shadow.x
  ctx.shadowOffsetY = style.shadow.y

  const fontSize = style.fontSize
  ctx.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`

  const lines = clip.text.split(/\n+/)
  const lineHeight = fontSize * style.lineHeight

  if (style.stroke.width > 0) {
    ctx.lineWidth = style.stroke.width * 2
    ctx.strokeStyle = style.stroke.color
  }

  if (clip.writingMode === 'vertical-rl') {
    ctx.rotate(Math.PI / 2)
  }

  lines.forEach((line, index) => {
    const y = index * lineHeight
    if (style.stroke.width > 0) {
      ctx.strokeText(line, 0, y)
    }
    ctx.fillText(line, 0, y)
  })

  ctx.restore()
}

const getTimelineDuration = (project: Project) => {
  let maxEnd = 0
  for (const track of project.tracks) {
    for (const clip of track.clips) {
      maxEnd = Math.max(maxEnd, clip.endMs)
    }
  }
  return Math.max(maxEnd, DEFAULT_TIMELINE_DURATION_MS)
}

const getOrderedTracks = (project: Project) => {
  const order: Record<Track['kind'], number> = {
    video: 0,
    text: 1,
    audio: 2,
  }

  return project.tracks
    .filter((track) => track.kind !== 'audio')
    .slice()
    .sort((a, b) => order[a.kind] - order[b.kind])
}

const toLinearGain = (db: number) => Math.pow(10, db / 20)

interface ExportOptions {
  project: Project
  onProgress?: ProgressCallback
  signal?: AbortSignal
}

export const exportProjectToWebVideo = async ({ project, onProgress, signal }: ExportOptions) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('Video export requires a browser environment')
  }

  const fps = Math.max(1, project.fps ?? 30)
  const durationMs = getTimelineDuration(project)
  const totalFrames = Math.ceil((durationMs / 1000) * fps)

  const canvas = document.createElement('canvas')
  canvas.width = project.output.width
  canvas.height = project.output.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Unable to create canvas context for export')

  const canvasStream = canvas.captureStream(fps)
  const tracks = [...canvasStream.getTracks()]

  const audioTrack = project.tracks.find((track) => track.kind === 'audio')
  const audioClips = audioTrack ? (audioTrack.clips as AudioClip[]) : []
  const audioSources: AudioBufferSourceNode[] = []
  let audioContext: AudioContext | null = null
  let destination: MediaStreamAudioDestinationNode | null = null

  if (audioClips.length > 0) {
    audioContext = new AudioContext()
    destination = audioContext.createMediaStreamDestination()

    for (const clip of audioClips) {
      try {
        const response = await fetch(clip.src)
        const buffer = await response.arrayBuffer()
        const decoded = await audioContext.decodeAudioData(buffer.slice(0))
        const source = audioContext.createBufferSource()
        const gainNode = audioContext.createGain()
        gainNode.gain.value = toLinearGain(clip.gainDb ?? 0)
        source.buffer = decoded
        source.connect(gainNode).connect(destination)
        const durationSec = Math.max(0, (clip.endMs - clip.startMs) / 1000)
        const when = audioContext.currentTime + clip.startMs / 1000
        source.start(when, 0, Math.min(durationSec, decoded.duration))
        audioSources.push(source)
      } catch (error) {
        console.warn('Failed to decode audio clip', error)
      }
    }

    if (destination) {
      tracks.push(...destination.stream.getAudioTracks())
    }

    await audioContext.resume()
  }

  const recorder = new MediaRecorder(new MediaStream(tracks), {
    mimeType: 'video/webm;codecs=vp9,opus',
  })
  const chunks: BlobPart[] = []

  const recordingPromise = new Promise<Blob>((resolve, reject) => {
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunks.push(event.data)
      }
    }
    recorder.onerror = (event) => {
      reject(event.error)
    }
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: recorder.mimeType }))
    }
  })

  recorder.start(Math.max(1000 / fps, 250))

  const orderedTracks = getOrderedTracks(project)
  const uniqueImageSources = new Set<string>()
  for (const track of orderedTracks) {
    for (const clip of track.clips) {
      if (clip.type === 'image') {
        uniqueImageSources.add(clip.src)
      }
    }
  }

  await Promise.all(Array.from(uniqueImageSources).map((src) => loadImage(src).catch(() => undefined)))

  for (let frame = 0; frame <= totalFrames; frame += 1) {
    if (signal?.aborted) {
      recorder.stop()
      audioSources.forEach((source) => source.stop())
      await audioContext?.close()
      throw new DOMException('Export aborted', 'AbortError')
    }

    const timeMs = Math.min(frame * (1000 / fps), durationMs)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    for (const track of orderedTracks) {
      for (const clip of track.clips) {
        if (timeMs < clip.startMs || timeMs > clip.endMs) continue

        if (clip.type === 'image') {
          await drawImageClip(ctx, project, clip)
        } else if (clip.type === 'text') {
          drawTextClip(ctx, project, clip)
        }
      }
    }

    onProgress?.(Math.min(0.95, frame / totalFrames))
    await wait(1000 / fps)
  }

  onProgress?.(0.98)
  await wait(300)

  recorder.stop()
  audioSources.forEach((source) => source.stop())
  await audioContext?.close()

  const blob = await recordingPromise
  onProgress?.(1)
  return blob
}
