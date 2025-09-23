import { useCallback } from 'react'
import { DEFAULT_TIMELINE_DURATION_MS } from '../../core/constants'
import type { AssetDragData } from '../../lib/dragDrop'
import { placeAssetOnTimeline } from '../../lib/placeAsset'
import type { Track } from '../../core/projectSchema'
import { useProjectStore } from '../../state/useProjectStore'
import { usePlaybackStore } from '../../state/usePlaybackStore'
import Ruler from './Ruler'
import ClipsTrack from './ClipsTrack'
import Waveform from './Waveform'

export default function Timeline() {
  const {
    project,
    selectedClipIds,
    selectClip,
    getAssetById,
    appendClipToTrack,
  } = useProjectStore()
  const { currentTimeMs, seekTo, setDuration } = usePlaybackStore()

  const handleTimelineClick = (timeMs: number) => {
    seekTo(timeMs)
  }

  const handleClipClick = (clipId: string) => {
    selectClip(clipId)
  }

  const commitDuration = useCallback((endMs: number) => {
    setDuration(Math.max(endMs, currentTimeMs))
  }, [currentTimeMs, setDuration])

  const handleAssetDrop = useCallback(async (
    track: Track,
    dropStartMs: number,
    asset: AssetDragData,
  ) => {
    if (!project) return

    const imported = getAssetById(asset.assetKind, asset.assetId)
    if (!imported) {
      console.warn('Asset not found for drop', asset)
      return
    }

    const placement = await placeAssetOnTimeline({
      project,
      asset: imported,
      assetKind: asset.assetKind,
      startMs: dropStartMs,
      targetTrackKind: track.kind,
      appendClip: appendClipToTrack,
      selectClip,
    })

    if (placement?.endMs) {
      commitDuration(placement.endMs)
    }
  }, [appendClipToTrack, commitDuration, getAssetById, project, selectClip])

  if (!project) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500">
        <p>No project loaded</p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-slate-950/70 backdrop-blur">
      {/* Ruler */}
      <div className="h-10 border-b border-slate-800 bg-slate-900/80 flex items-center px-4">
        <Ruler
          duration={DEFAULT_TIMELINE_DURATION_MS}
          currentTime={currentTimeMs}
          onSeek={handleTimelineClick}
        />
      </div>

      {/* Tracks */}
      <div className="flex-1 overflow-y-auto">
        {project.tracks.map((track) => (
          <div key={track.id} className="border-b border-gray-100">
            <div className="h-12 flex items-center px-4 bg-slate-900/70 border-b border-slate-800 text-slate-200">
              <div className="flex items-center space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                  track.kind === 'video' ? 'bg-blue-500/20 text-blue-300' :
                  track.kind === 'audio' ? 'bg-emerald-500/20 text-emerald-300' :
                  'bg-purple-500/20 text-purple-300'
                }`}>
                  {track.kind === 'video' ? '🎞️' : track.kind === 'audio' ? '🔊' : '🔤'}
                </div>
                <div>
                  <span className="text-sm font-semibold capitalize tracking-wide">
                    {track.kind} Track
                  </span>
                  <p className="text-xs text-slate-400">Drop {track.kind === 'audio' ? 'audio waveforms' : track.kind === 'video' ? 'images & video frames' : 'captions'} here</p>
                </div>
              </div>
            </div>

            <div className="h-20 bg-slate-900/60">
              <ClipsTrack
                track={track}
                currentTime={currentTimeMs}
                selectedClipIds={selectedClipIds}
                onClipClick={handleClipClick}
                onAssetDrop={handleAssetDrop}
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
