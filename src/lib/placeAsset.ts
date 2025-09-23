import { DEFAULT_CLIP_DURATION_MS } from '../core/constants'
import { parseSrt } from '../core/importers/parseSrt'
import type { Project, Track, TextClip, ImageClip, AudioClip } from '../core/projectSchema'
import type { AssetDragKind } from './dragDrop'
import type { ImportedAsset } from '../state/useProjectStore'

interface PlaceAssetParams {
  project: Project
  asset: ImportedAsset
  assetKind: AssetDragKind
  startMs: number
  targetTrackKind?: Track['kind']
  appendClip: (kind: Track['kind'], clip: TextClip | ImageClip | AudioClip) => void
  selectClip: (clipId: string) => void
}

const audioDurationCache = new Map<string, number>()

const loadAudioDurationMs = async (src: string): Promise<number | null> => {
  if (audioDurationCache.has(src)) {
    return audioDurationCache.get(src) ?? null
  }

  if (typeof document === 'undefined') {
    return null
  }

  return new Promise((resolve) => {
    const audio = document.createElement('audio')
    audio.preload = 'metadata'
    audio.crossOrigin = 'anonymous'
    audio.onloadedmetadata = () => {
      const duration = Number.isFinite(audio.duration) ? Math.max(0, audio.duration * 1000) : null
      if (typeof duration === 'number') {
        audioDurationCache.set(src, duration)
      }
      resolve(duration)
    }
    audio.onerror = () => resolve(null)
    audio.src = src
  })
}

const loadImageDimensions = (src: string): Promise<{ width: number; height: number }> =>
  new Promise((resolve) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      resolve({ width: image.naturalWidth || 640, height: image.naturalHeight || 360 })
    }
    image.onerror = () => {
      resolve({ width: 640, height: 360 })
    }
    image.src = src
  })

export const placeAssetOnTimeline = async ({
  project,
  asset,
  assetKind,
  startMs,
  targetTrackKind,
  appendClip,
  selectClip,
}: PlaceAssetParams): Promise<{ endMs: number; clipId: string } | null> => {
  if (assetKind === 'image') {
    const dimensions = await loadImageDimensions(asset.url)
    const endMs = startMs + DEFAULT_CLIP_DURATION_MS
    const clip: ImageClip = {
      id: crypto.randomUUID(),
      type: 'image',
      src: asset.url,
      assetId: asset.id,
      fit: 'cover',
      width: dimensions.width,
      height: dimensions.height,
      startMs,
      endMs,
      transform: {
        matrix: [
          1, 0,
          0, 1,
          project.baseWidth / 2 - dimensions.width / 2,
          project.baseHeight / 2 - dimensions.height / 2,
        ],
      },
    }

    appendClip(targetTrackKind ?? 'video', clip)
    selectClip(clip.id)
    return { endMs, clipId: clip.id }
  }

  if (assetKind === 'audio') {
    let clipDuration = DEFAULT_CLIP_DURATION_MS

    try {
      const detected = await loadAudioDurationMs(asset.url)
      if (detected && detected > 0) {
        clipDuration = Math.max(clipDuration, detected)
      }
    } catch (error) {
      console.warn('Failed to detect audio duration', error)
    }

    const endMs = startMs + clipDuration
    const clip: AudioClip = {
      id: crypto.randomUUID(),
      type: 'audio',
      src: asset.url,
      assetId: asset.id,
      startMs,
      endMs,
      gainDb: 0,
    }

    appendClip('audio', clip)
    selectClip(clip.id)
    return { endMs, clipId: clip.id }
  }

  if (assetKind === 'subtitle') {
    let fileText = ''
    try {
      fileText = asset.file
        ? await asset.file.text()
        : await fetch(asset.url).then((response) => response.text())
    } catch (error) {
      console.error('Failed to read subtitle asset', error)
      return null
    }

    const cues = parseSrt(fileText)
    if (cues.length === 0) {
      return null
    }

    const firstStart = cues[0].startMs
    let maxEnd = 0
    let lastClipId = ''
    cues.forEach((cue) => {
      const offset = startMs - firstStart
      const cueStart = Math.max(0, cue.startMs + offset)
      const cueEnd = Math.max(cueStart + 1, cue.endMs + offset)

      const clip: TextClip = {
        id: crypto.randomUUID(),
        type: 'text',
        text: cue.text,
        sourceAssetId: asset.id,
        writingMode: 'horizontal-tb',
        startMs: cueStart,
        endMs: cueEnd,
        transform: {
          matrix: [1, 0, 0, 1, project.baseWidth * 0.1, project.baseHeight * 0.75],
        },
        style: {
          fontFamily: 'Inter',
          fontWeight: 600,
          fontSize: 48,
          lineHeight: 1.1,
          letterSpacing: 0,
          color: '#ffffff',
          stroke: { width: 2, color: '#000000' },
          shadow: { x: 0, y: 4, blur: 12, color: '#00000088' },
        },
      }

      appendClip('text', clip)
      lastClipId = clip.id
      maxEnd = Math.max(maxEnd, cueEnd)
    })

    if (lastClipId) {
      selectClip(lastClipId)
    }

    return { endMs: maxEnd, clipId: lastClipId }
  }

  return null
}
