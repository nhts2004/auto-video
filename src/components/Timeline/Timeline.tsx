import { useProjectStore } from '../../state/useProjectStore'
import { usePlaybackStore } from '../../state/usePlaybackStore'
import Ruler from './Ruler'
import ClipsTrack from './ClipsTrack'
import Waveform from './Waveform'

export default function Timeline() {
  const { project, selectedClipIds, selectClip } = useProjectStore()
  const { currentTimeMs, seekTo } = usePlaybackStore()

  if (!project) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500">
        <p>No project loaded</p>
      </div>
    )
  }

  const handleTimelineClick = (timeMs: number) => {
    seekTo(timeMs)
  }

  const handleClipClick = (clipId: string) => {
    selectClip(clipId)
  }

  return (
    <div className="h-full flex flex-col">
      {/* Ruler */}
      <div className="h-8 border-b border-gray-200">
        <Ruler 
          duration={60000} // 60 seconds for demo
          currentTime={currentTimeMs}
          onSeek={handleTimelineClick}
        />
      </div>

      {/* Tracks */}
      <div className="flex-1 overflow-y-auto">
        {project.tracks.map((track) => (
          <div key={track.id} className="border-b border-gray-100">
            <div className="h-12 flex items-center px-4 bg-gray-50 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  track.kind === 'video' ? 'bg-blue-500' :
                  track.kind === 'audio' ? 'bg-green-500' :
                  'bg-purple-500'
                }`} />
                <span className="text-sm font-medium text-gray-700 capitalize">
                  {track.kind} Track
                </span>
              </div>
            </div>
            
            <div className="h-16">
              <ClipsTrack
                track={track}
                currentTime={currentTimeMs}
                selectedClipIds={selectedClipIds}
                onClipClick={handleClipClick}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Waveform (if audio track exists) */}
      {project.tracks.some(track => track.kind === 'audio') && (
        <div className="h-24 border-t border-gray-200">
          <Waveform />
        </div>
      )}
    </div>
  )
}
