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
}

export default function ClipsTrack({ track, currentTime, selectedClipIds, onClipClick, onAssetDrop }: ClipsTrackProps) {
  const handleClipClick = (clipId: string) => {
    onClipClick(clipId)
  }

  const getClipColor = (clip: TextClip | ImageClip | AudioClip) => {
    if (clip.type === 'text') return 'bg-purple-500'
    if (clip.type === 'image') return 'bg-blue-500'
    if (clip.type === 'audio') return 'bg-green-500'
    return 'bg-gray-500'
  }

  const getClipLabel = (clip: TextClip | ImageClip | AudioClip) => {
    if (clip.type === 'text') return clip.text.slice(0, 20) + (clip.text.length > 20 ? '...' : '')
    if (clip.type === 'image') return 'Image'
    if (clip.type === 'audio') return 'Audio'
    return 'Clip'
  }

  const handleDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!onAssetDrop) return
    const payload = readAssetDragData(event)
    if (!payload) return

    const accept =
      (payload.assetKind === 'image' && track.kind !== 'audio') ||
      (payload.assetKind === 'audio' && track.kind === 'audio') ||
      (payload.assetKind === 'subtitle' && track.kind === 'text')

    if (!accept) return

    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  }

  const handleDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!onAssetDrop) return

    const payload = readAssetDragData(event)
    if (!payload) return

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
            className={`absolute top-1 h-10 cursor-pointer rounded border-2 transition-all ${
              isSelected 
                ? 'border-primary-500 bg-primary-100' 
                : 'border-gray-300 bg-white hover:border-gray-400'
            } ${isActive ? 'ring-2 ring-primary-300' : ''}`}
            style={{
              left: `${left}%`,
              width: `${width}%`,
              minWidth: '20px'
            }}
            onClick={() => handleClipClick(clip.id)}
          >
            <div className="flex items-center h-full px-2">
              <div className={`w-2 h-2 rounded-full mr-2 ${getClipColor(clip)}`} />
              <span className="text-xs text-gray-700 truncate">
                {getClipLabel(clip)}
              </span>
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
