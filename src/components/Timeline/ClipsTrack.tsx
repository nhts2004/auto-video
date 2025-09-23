import { useMemo } from 'react'
import type { PointerEvent as ReactPointerEvent, DragEvent as ReactDragEvent } from 'react'
import { Track, TextClip, ImageClip, AudioClip } from '../../core/projectSchema'
import type { AssetDragData } from '../../lib/dragDrop'
import { readAssetDragData } from '../../lib/dragDrop'
import { useProjectStore } from '../../state/useProjectStore'
import { usePlaybackStore } from '../../state/usePlaybackStore'

interface ClipsTrackProps {
  track: Track
  currentTime: number
  selectedClipIds: string[]
  onClipClick: (clipId: string) => void
  onAssetDrop?: (track: Track, startMs: number, asset: AssetDragData) => void
  onFilesDrop?: (track: Track, startMs: number, files: FileList | File[]) => void
  getClipLabel?: (clip: TextClip | ImageClip | AudioClip, track: Track) => string
  msPerPixel: number
  timelineWidth: number
  durationMs: number
}

const MIN_CLIP_LENGTH_MS = 200
const HANDLE_WIDTH = 10

const getClipTint = (clip: TextClip | ImageClip | AudioClip) => {
  if (clip.type === 'text') return 'bg-purple-500/30 border-purple-400/70 text-purple-50'
  if (clip.type === 'image') return 'bg-blue-500/30 border-blue-400/70 text-blue-50'
  if (clip.type === 'audio') return 'bg-emerald-500/25 border-emerald-400/70 text-emerald-50'
  return 'bg-slate-600/40 border-slate-500/60 text-slate-100'
}

const getClipBadge = (clip: TextClip | ImageClip | AudioClip) => {
  if (clip.type === 'text') return 'Caption'
  if (clip.type === 'image') return 'Visual'
  if (clip.type === 'audio') return 'Audio'
  return 'Clip'
}

const roundTime = (value: number) => Math.max(0, Math.round(value))

export default function ClipsTrack({
  track,
  currentTime,
  selectedClipIds,
  onClipClick,
  onAssetDrop,
  onFilesDrop,
  getClipLabel,
  msPerPixel,
  timelineWidth,
  durationMs,
}: ClipsTrackProps) {
  const updateClip = useProjectStore((state) => state.updateClip)
  const removeClip = useProjectStore((state) => state.removeClip)
  const clearSelection = useProjectStore((state) => state.clearSelection)
  const setDuration = usePlaybackStore((state) => state.setDuration)

  const handleDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!onAssetDrop) return
    const payload = readAssetDragData(event)
    const hasFiles = event.dataTransfer?.files?.length

    if (payload) {
      const accept =
        (payload.assetKind === 'image' && track.kind !== 'audio') ||
        (payload.assetKind === 'audio' && track.kind === 'audio') ||
        (payload.assetKind === 'subtitle' && track.kind === 'text')

      if (!accept) return

      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
      return
    }

    if (hasFiles) {
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
    }
  }

  const resolveDropStart = (event: ReactPointerEvent<HTMLDivElement> | ReactDragEvent<HTMLDivElement>) => {
    const bounds = (event.currentTarget as HTMLDivElement).getBoundingClientRect()
    const offsetX = 'clientX' in event ? event.clientX - bounds.left : 0
    const startMs = roundTime(offsetX * msPerPixel)
    return startMs
  }

  const handleDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    const payload = readAssetDragData(event)
    const files = event.dataTransfer?.files

    if (payload && onAssetDrop) {
      const accept =
        (payload.assetKind === 'image' && track.kind !== 'audio') ||
        (payload.assetKind === 'audio' && track.kind === 'audio') ||
        (payload.assetKind === 'subtitle' && track.kind === 'text')

      if (!accept) return

      event.preventDefault()
      const startMs = resolveDropStart(event)
      onAssetDrop(track, startMs, payload)
      return
    }

    if (files && files.length > 0 && onFilesDrop) {
      event.preventDefault()
      const startMs = resolveDropStart(event)
      onFilesDrop(track, startMs, files)
    }
  }

  const beginInteraction = (
    clip: TextClip | ImageClip | AudioClip,
    mode: 'move' | 'resize-start' | 'resize-end',
  ) => (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    onClipClick(clip.id)

    const pointerId = event.pointerId
    const startX = event.clientX
    const initialStart = clip.startMs
    const initialEnd = clip.endMs
    const initialDuration = Math.max(MIN_CLIP_LENGTH_MS, initialEnd - initialStart)
    const element = event.currentTarget as HTMLElement

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const deltaPx = moveEvent.clientX - startX
      const deltaMs = deltaPx * msPerPixel
      let nextStart = initialStart
      let nextEnd = initialEnd

      if (mode === 'move') {
        nextStart = Math.max(0, roundTime(initialStart + deltaMs))
        nextEnd = nextStart + initialDuration
      } else if (mode === 'resize-start') {
        nextStart = Math.min(roundTime(initialStart + deltaMs), nextEnd - MIN_CLIP_LENGTH_MS)
        nextStart = Math.max(0, nextStart)
      } else if (mode === 'resize-end') {
        nextEnd = Math.max(roundTime(initialEnd + deltaMs), nextStart + MIN_CLIP_LENGTH_MS)
      }

      if (nextEnd <= nextStart) {
        nextEnd = nextStart + MIN_CLIP_LENGTH_MS
      }

      updateClip(clip.id, {
        startMs: nextStart,
        endMs: nextEnd,
      })

      if (nextEnd > durationMs) {
        setDuration(nextEnd)
      }
    }

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      document.body.style.cursor = ''
      try {
        element.releasePointerCapture(pointerId)
      } catch {
        // Ignore if pointer capture was not set
      }
    }

    document.body.style.cursor = mode === 'move' ? 'grabbing' : 'ew-resize'
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp, { once: true })
    try {
      element.setPointerCapture(pointerId)
    } catch {
      // Some browsers may throw if capture is unsupported
    }
  }

  const fallbackClipLabel = useMemo(() => {
    return (clip: TextClip | ImageClip | AudioClip) => {
      if (clip.type === 'text') return clip.text.slice(0, 32) + (clip.text.length > 32 ? '…' : '')
      if (clip.type === 'image') return 'Image'
      if (clip.type === 'audio') return 'Audio'
      return 'Clip'
    }
  }, [])

  const trackHeightClass = track.kind === 'text' ? 'h-28' : 'h-24'

  return (
    <div
      className={`relative ${trackHeightClass} bg-slate-900/40 border-b border-slate-800`}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onPointerDown={(event) => {
        // Deselect when empty area clicked
        if ((event.target as HTMLElement).dataset.clipId) return
        if (event.button === 0) {
          event.currentTarget.releasePointerCapture?.(event.pointerId)
        }
        clearSelection()
      }}
      style={{ width: `${timelineWidth}px` }}
    >
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-primary-500/60 pointer-events-none"
        style={{ left: `${currentTime / msPerPixel}px` }}
      />

      {track.clips.map((clip) => {
        const left = clip.startMs / msPerPixel
        const width = Math.max((clip.endMs - clip.startMs) / msPerPixel, HANDLE_WIDTH * 2)
        const isSelected = selectedClipIds.includes(clip.id)
        const isActive = currentTime >= clip.startMs && currentTime <= clip.endMs
        const label = getClipLabel ? getClipLabel(clip, track) : fallbackClipLabel(clip)

        return (
          <div
            key={clip.id}
            data-clip-id={clip.id}
            className={`group absolute top-3 h-[72px] rounded-md border shadow-lg transition-all ${
              isSelected
                ? 'ring-2 ring-primary-400 border-primary-400/70 bg-primary-500/30'
                : `${getClipTint(clip)} ${isActive ? 'shadow-primary-500/30' : 'shadow-black/30'}`
            }`}
            style={{
              left: `${left}px`,
              width: `${width}px`,
            }}
          >
            <button
              type="button"
              className={`absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/70 text-xs font-semibold text-slate-200 transition-opacity hover:bg-red-500/80 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 ${
                isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
              onClick={(event) => {
                event.stopPropagation()
                removeClip(clip.id)
              }}
              aria-label="Remove clip"
            >
              ×
            </button>
            <div
              className="absolute inset-y-1 left-0 w-2 cursor-ew-resize rounded-l-md bg-black/10"
              onPointerDown={beginInteraction(clip, 'resize-start')}
            />
            <div
              className="absolute inset-y-1 right-0 w-2 cursor-ew-resize rounded-r-md bg-black/10"
              onPointerDown={beginInteraction(clip, 'resize-end')}
            />
            <div
              className="h-full px-4 py-2 flex flex-col justify-between cursor-grab select-none"
              onPointerDown={beginInteraction(clip, 'move')}
            >
              <div className="flex items-center justify-between text-[11px] uppercase tracking-widest font-semibold">
                <span>{getClipBadge(clip)}</span>
                <span>{Math.max(0, Math.round((clip.endMs - clip.startMs) / 1000 * 10) / 10)}s</span>
              </div>
              <div className="text-xs font-medium leading-tight whitespace-pre-line break-words overflow-hidden">
                {clip.type === 'text' ? clip.text : label}
              </div>
            </div>
          </div>
        )
      })}

      {track.clips.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-slate-600 text-xs text-center px-4">
          {track.kind === 'text'
            ? 'Drop an SRT file here or double-click a subtitle asset to add captions.'
            : 'Drop clips here to start building your sequence'}
        </div>
      )}
    </div>
  )
}
