import type { DragEvent as ReactDragEvent } from 'react'
import { Track, TextClip, ImageClip, AudioClip } from '../../core/projectSchema'
import { DEFAULT_TIMELINE_DURATION_MS } from '../../core/constants'
import type { AssetDragData } from '../../lib/dragDrop'
import { readAssetDragData } from '../../lib/dragDrop'

interface ClipsTrackProps {
  track: Track
  currentTime: number
  selectedClipIds: string[]
  onClipClick: (clipId: string) => void
  onAssetDrop?: (track: Track, startMs: number, asset: AssetDragData) => void
  onFilesDrop?: (track: Track, startMs: number, files: FileList | File[]) => void
  getClipLabel?: (clip: TextClip | ImageClip | AudioClip, track: Track) => string
}

export default function ClipsTrack({ track, currentTime, selectedClipIds, onClipClick, onAssetDrop, onFilesDrop, getClipLabel }: ClipsTrackProps) {
  const handleClipClick = (clipId: string) => {
    onClipClick(clipId)
  }

  const getClipColor = (clip: TextClip | ImageClip | AudioClip) => {
    if (clip.type === 'text') return 'bg-purple-500'
    if (clip.type === 'image') return 'bg-blue-500'
    if (clip.type === 'audio') return 'bg-green-500'
    return 'bg-gray-500'
  }

  const fallbackClipLabel = (clip: TextClip | ImageClip | AudioClip) => {
    if (clip.type === 'text') return clip.text.slice(0, 20) + (clip.text.length > 20 ? '...' : '')
    if (clip.type === 'image') return 'Image'
    if (clip.type === 'audio') return 'Audio'
    return 'Clip'
  }

  const getClipTint = (clip: TextClip | ImageClip | AudioClip) => {
    if (clip.type === 'text') return 'bg-purple-500/30 border-purple-400/60 text-purple-100'
    if (clip.type === 'image') return 'bg-sky-500/30 border-sky-400/60 text-sky-100'
    if (clip.type === 'audio') return 'bg-emerald-500/25 border-emerald-400/50 text-emerald-100'
    return 'bg-slate-600/40 border-slate-500/50 text-slate-100'
  }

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

      const bounds = (event.currentTarget as HTMLDivElement).getBoundingClientRect()
      const ratio = (event.clientX - bounds.left) / bounds.width
      const startMs = Math.max(0, Math.min(DEFAULT_TIMELINE_DURATION_MS, ratio * DEFAULT_TIMELINE_DURATION_MS))

      onAssetDrop(track, startMs, payload)
      return
    }

    if (files && files.length > 0 && onFilesDrop) {
      event.preventDefault()
      const bounds = (event.currentTarget as HTMLDivElement).getBoundingClientRect()
      const ratio = (event.clientX - bounds.left) / bounds.width
      const startMs = Math.max(0, Math.min(DEFAULT_TIMELINE_DURATION_MS, ratio * DEFAULT_TIMELINE_DURATION_MS))
      onFilesDrop(track, startMs, files)
    }
  }

  return (
    <div
      className="relative h-full bg-slate-900/40 border-t border-slate-800"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Current time indicator */}
      <div
        className="absolute top-0 w-0.5 h-full bg-primary-500 pointer-events-none z-10"
        style={{ left: `${(currentTime / DEFAULT_TIMELINE_DURATION_MS) * 100}%` }}
      />

      {/* Clips */}
      {track.clips.map((clip) => {
        const left = (clip.startMs / DEFAULT_TIMELINE_DURATION_MS) * 100
        const width = ((clip.endMs - clip.startMs) / DEFAULT_TIMELINE_DURATION_MS) * 100
        const isSelected = selectedClipIds.includes(clip.id)
        const isActive = currentTime >= clip.startMs && currentTime <= clip.endMs

        return (
          <div
            key={clip.id}
            className={`absolute top-1 h-12 cursor-pointer rounded-md border backdrop-blur transition-all ${
              isSelected
                ? 'ring-2 ring-primary-400 border-primary-500/60 bg-primary-500/30'
                : `${getClipTint(clip)} hover:border-white/70`
            } ${isActive ? 'shadow-lg shadow-primary-500/30' : 'shadow-sm shadow-black/20'}`}
            style={{
              left: `${left}%`,
              width: `${width}%`,
              minWidth: '24px'
            }}
            onClick={() => handleClipClick(clip.id)}
          >
            <div className="flex items-center h-full px-3 space-x-2">
              <div className={`w-2 h-2 rounded-full ${getClipColor(clip)}`} />
              <div className="flex flex-col">
                <span className="text-xs font-medium tracking-wide uppercase opacity-80">
                  {clip.type === 'text' ? 'Subtitle' : clip.type === 'image' ? 'Visual' : 'Audio'}
                </span>
                <span className="text-xs truncate font-semibold">
                  {getClipLabel ? getClipLabel(clip, track) : fallbackClipLabel(clip)}
                </span>
              </div>
            </div>
          </div>
        )
      })}
      
      {/* Empty state */}
      {track.clips.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
          No clips in this track
        </div>
      )}
    </div>
  )
}