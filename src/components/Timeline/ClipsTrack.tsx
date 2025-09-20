import { Track, TextClip, ImageClip, AudioClip } from '../../core/projectSchema'

interface ClipsTrackProps {
  track: Track
  currentTime: number
  selectedClipIds: string[]
  onClipClick: (clipId: string) => void
}

export default function ClipsTrack({ track, currentTime, selectedClipIds, onClipClick }: ClipsTrackProps) {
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

  return (
    <div className="relative h-full bg-white">
      {/* Current time indicator */}
      <div
        className="absolute top-0 w-0.5 h-full bg-primary-500 pointer-events-none z-10"
        style={{ left: `${(currentTime / 60000) * 100}%` }}
      />
      
      {/* Clips */}
      {track.clips.map((clip) => {
        const left = (clip.startMs / 60000) * 100 // Assuming 60s duration for demo
        const width = ((clip.endMs - clip.startMs) / 60000) * 100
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
