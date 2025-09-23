import { useCallback } from 'react'
import { DEFAULT_CLIP_DURATION_MS, MIN_TIMELINE_DURATION_MS } from '../../core/constants'
import type { AssetDragData } from '../../lib/dragDrop'
import { placeAssetOnTimeline } from '../../lib/placeAsset'
import type { Track } from '../../core/projectSchema'
import { useProjectStore } from '../../state/useProjectStore'
import { usePlaybackStore } from '../../state/usePlaybackStore'
import Ruler from './Ruler'
import ClipsTrack from './ClipsTrack'
import Waveform from './Waveform'
import { partitionFilesByType } from '../../lib/assetImport'
import { useTimelineStore, TIMELINE_MAX_ZOOM, TIMELINE_MIN_ZOOM } from '../../state/useTimelineStore'
import { formatTimeWithMs } from '../../core/engine/time'

const TRACK_META: Record<Track['kind'], { icon: string; label: string; hint: string }> = {
  video: { icon: '🎞️', label: 'Video', hint: 'Drop images or motion graphics here' },
  audio: { icon: '🔊', label: 'Audio', hint: 'Drop music or narration here' },
  text: { icon: '🔤', label: 'Captions', hint: 'Drop SRT files or create text' },
}

export default function Timeline() {
  const {
    project,
    selectedClipIds,
    selectClip,
    getAssetById,
    appendClipToTrack,
    addImageAssets,
    addAudioAssets,
    addSubtitleAssets,
    imageAssets,
    audioAssets,
    subtitleAssets,
  } = useProjectStore()
  const { currentTimeMs, seekTo, setDuration, durationMs } = usePlaybackStore()
  const { zoom, setZoom, zoomIn, zoomOut, resetZoom, baseMsPerPixel } = useTimelineStore()

  const msPerPixel = baseMsPerPixel / zoom
  const effectiveDuration = Math.max(durationMs, MIN_TIMELINE_DURATION_MS)
  const timelineWidthPx = Math.max(1, effectiveDuration / msPerPixel)

  const handleTimelineClick = (timeMs: number) => {
    seekTo(timeMs)
  }

  const handleClipClick = (clipId: string) => {
    selectClip(clipId)
  }

  const commitDuration = useCallback((endMs: number) => {
    setDuration(Math.max(endMs, effectiveDuration))
  }, [effectiveDuration, setDuration])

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
      startMs: Math.max(0, dropStartMs),
      targetTrackKind: track.kind,
      appendClip: appendClipToTrack,
      selectClip,
    })

    if (placement?.endMs) {
      commitDuration(placement.endMs)
    }
  }, [appendClipToTrack, commitDuration, getAssetById, project, selectClip])

  const handleFilesDrop = useCallback(async (
    track: Track,
    dropStartMs: number,
    files: FileList | File[],
  ) => {
    if (!project) return

    const partitions = partitionFilesByType(files, {
      images: imageAssets,
      audio: audioAssets,
      subtitles: subtitleAssets,
    })

    const dropAssets = async (
      assets: ReturnType<typeof partitionFilesByType>['images'],
      kind: AssetDragData['assetKind'],
    ) => {
      if (assets.length === 0) return

      if (kind === 'image') addImageAssets(assets)
      if (kind === 'audio') addAudioAssets(assets)
      if (kind === 'subtitle') addSubtitleAssets(assets)

      let offset = 0
      for (const asset of assets) {
        const placement = await placeAssetOnTimeline({
          project,
          asset,
          assetKind: kind,
          startMs: Math.max(0, dropStartMs + offset),
          targetTrackKind: track.kind,
          appendClip: appendClipToTrack,
          selectClip,
        })

        if (placement) {
          commitDuration(placement.endMs)
          offset += DEFAULT_CLIP_DURATION_MS
        }
      }
    }

    if (track.kind !== 'audio') {
      await dropAssets(partitions.images, 'image')
    }

    if (track.kind === 'audio') {
      await dropAssets(partitions.audio, 'audio')
    }

    if (track.kind === 'text') {
      await dropAssets(partitions.subtitles, 'subtitle')
    }
  }, [addAudioAssets, addImageAssets, addSubtitleAssets, appendClipToTrack, audioAssets, commitDuration, imageAssets, project, selectClip, subtitleAssets])

  const resolveClipLabel = useCallback((clip: Track['clips'][number], track: Track) => {
    if (clip.type === 'image') {
      const asset = clip.assetId ? getAssetById('image', clip.assetId) : null
      return asset?.name ?? 'Image'
    }

    if (clip.type === 'audio') {
      const asset = clip.assetId ? getAssetById('audio', clip.assetId) : null
      return asset?.name ?? 'Audio'
    }

    if (clip.type === 'text') {
      if (clip.sourceAssetId) {
        const asset = getAssetById('subtitle', clip.sourceAssetId)
        if (asset?.name) {
          return asset.name
        }
      }

      const text = clip.text.trim()
      const lines = text.split(/\n+/)
      return lines[0]?.slice(0, 32) ?? 'Subtitle'
    }

    return `${track.kind} clip`
  }, [getAssetById])

  const onWheelZoom = (event: React.WheelEvent<HTMLDivElement>) => {
    if (!event.ctrlKey && !event.metaKey) return
    event.preventDefault()
    if (event.deltaY > 0) {
      zoomOut()
    } else {
      zoomIn()
    }
  }

  if (!project) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500">
        <p>No project loaded</p>
      </div>
    )
  }

  return (
    <div className="h-full min-h-0 flex flex-col bg-slate-950/80 backdrop-blur">
      <div className="h-14 px-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
        <div className="flex items-center space-x-3">
          <span className="text-sm font-semibold uppercase tracking-widest text-slate-300">Timeline</span>
          <button
            type="button"
            onClick={zoomOut}
            className="px-2 py-1 rounded bg-slate-800 text-slate-200 text-xs hover:bg-slate-700"
          >
            –
          </button>
          <input
            type="range"
            min={TIMELINE_MIN_ZOOM}
            max={TIMELINE_MAX_ZOOM}
            step={0.05}
            value={zoom}
            onChange={(event) => setZoom(parseFloat(event.target.value))}
            className="w-40 accent-primary-500"
          />
          <button
            type="button"
            onClick={zoomIn}
            className="px-2 py-1 rounded bg-slate-800 text-slate-200 text-xs hover:bg-slate-700"
          >
            +
          </button>
          <button
            type="button"
            onClick={resetZoom}
            className="text-xs px-2 py-1 rounded border border-slate-700 text-slate-300 hover:border-primary-400"
          >
            Fit
          </button>
        </div>
        <div className="flex items-center text-xs text-slate-400 space-x-6 font-mono">
          <span>Playhead {formatTimeWithMs(currentTimeMs)}</span>
          <span>Duration {formatTimeWithMs(effectiveDuration)}</span>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex overflow-hidden" onWheel={onWheelZoom}>
        <div className="w-48 shrink-0 border-r border-slate-800 bg-slate-900/60">
          <div className="h-12 border-b border-slate-800 flex items-center px-3 text-xs uppercase tracking-widest text-slate-500">
            Tracks
          </div>
          {project.tracks.map((track) => {
            const meta = TRACK_META[track.kind]
            return (
              <div
                key={track.id}
                className="h-24 border-b border-slate-800 px-3 flex flex-col justify-center space-y-1"
              >
                <div className="flex items-center space-x-2 text-slate-200">
                  <span className="text-lg" aria-hidden>{meta.icon}</span>
                  <span className="font-semibold text-sm">{meta.label}</span>
                </div>
                <p className="text-xs text-slate-500 leading-snug">{meta.hint}</p>
              </div>
            )
          })}
        </div>

        <div className="flex-1 min-w-0 overflow-auto relative">
          <div className="min-w-full" style={{ width: `${timelineWidthPx}px` }}>
            <div className="sticky top-0 z-10">
              <Ruler
                duration={effectiveDuration}
                currentTime={currentTimeMs}
                onSeek={handleTimelineClick}
                msPerPixel={msPerPixel}
              />
            </div>
            {project.tracks.map((track) => (
              <ClipsTrack
                key={track.id}
                track={track}
                currentTime={currentTimeMs}
                selectedClipIds={selectedClipIds}
                onClipClick={handleClipClick}
                onAssetDrop={handleAssetDrop}
                onFilesDrop={handleFilesDrop}
                getClipLabel={resolveClipLabel}
                msPerPixel={msPerPixel}
                timelineWidth={timelineWidthPx}
                durationMs={effectiveDuration}
              />
            ))}
          </div>
        </div>
      </div>

      {project.tracks.some(track => track.kind === 'audio') && (
        <div className="h-24 border-t border-slate-900 bg-slate-950/90">
          <Waveform width={timelineWidthPx} msPerPixel={msPerPixel} />
        </div>
      )}
    </div>
  )
}
