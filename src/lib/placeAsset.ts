import { DEFAULT_CLIP_DURATION_MS, DEFAULT_TIMELINE_DURATION_MS } from '../core/constants'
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

const clampEnd = (startMs: number) => {
  const rawEnd = startMs + DEFAULT_CLIP_DURATION_MS
  return Math.min(rawEnd, DEFAULT_TIMELINE_DURATION_MS)
}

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
    const endMs = clampEnd(startMs)
    const clip: ImageClip = {
      id: crypto.randomUUID(),
      type: 'image',
      src: asset.url,
      fit: 'cover',
      startMs,
      endMs,
      transform: {
        matrix: [
          1, 0,
          0, 1,
          project.baseWidth / 2 - 150,
          project.baseHeight / 2 - 100,
        ],
      },
    }

    appendClip(targetTrackKind ?? 'video', clip)
    selectClip(clip.id)
    return { endMs, clipId: clip.id }
  }

  if (assetKind === 'audio') {
    const endMs = clampEnd(startMs)
    const clip: AudioClip = {
      id: crypto.randomUUID(),
      type: 'audio',
      src: asset.url,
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
      const cueEnd = Math.min(DEFAULT_TIMELINE_DURATION_MS, cue.endMs + offset)

      const clip: TextClip = {
        id: crypto.randomUUID(),
        type: 'text',
        text: cue.text,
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
