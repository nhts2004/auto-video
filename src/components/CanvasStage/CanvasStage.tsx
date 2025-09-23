import { useCallback, useEffect, useRef, useState } from 'react'
import { CANVAS_BACKGROUND_PATTERN, DEFAULT_CLIP_DURATION_MS, DEFAULT_TIMELINE_DURATION_MS } from '../../core/constants'
import type { AssetDragKind } from '../../lib/dragDrop'
import { readAssetDragData } from '../../lib/dragDrop'
import { placeAssetOnTimeline } from '../../lib/placeAsset'
import { useProjectStore } from '../../state/useProjectStore'
import { usePlaybackStore } from '../../state/usePlaybackStore'
import { partitionFilesByType } from '../../lib/assetImport'
import MoveableOverlay from './MoveableOverlay'

export default function CanvasStage() {
  const {
    project,
    selectedClipIds,
    getClipsAtTime,
    getAssetById,
    appendClipToTrack,
    selectClip,
    updateClip,
    getClipById,
    addImageAssets,
    addAudioAssets,
    addSubtitleAssets,
    imageAssets,
    audioAssets,
    subtitleAssets,
  } = useProjectStore()
  const { currentTimeMs, durationMs, setDuration } = usePlaybackStore()
  const stageRef = useRef<HTMLDivElement | null>(null)
  const clipRefs = useRef(new Map<string, HTMLDivElement>())
  const [moveableTarget, setMoveableTarget] = useState<HTMLElement | null>(null)
  const [hoveredAsset, setHoveredAsset] = useState<AssetDragKind | null>(null)

  const activeClips = project ? getClipsAtTime(currentTimeMs) : []
  const selectedClip = selectedClipIds.length === 1 ?
    getClipById(selectedClipIds[0]) : null

  const scaleX = project ? project.output.width / project.baseWidth : 1
  const scaleY = project ? project.output.height / project.baseHeight : 1
  const stageScale = Math.min(scaleX, scaleY)

  useEffect(() => {
    if (!selectedClip) {
      setMoveableTarget(null)
      return
    }

    const target = clipRefs.current.get(selectedClip.id) ?? null
    setMoveableTarget(target)
  }, [selectedClip])

  const commitDuration = useCallback((endMs: number) => {
    setDuration(Math.max(endMs, durationMs))
  }, [durationMs, setDuration])

  const registerClipRef = useCallback((clipId: string) => (node: HTMLDivElement | null) => {
    if (node) {
      clipRefs.current.set(clipId, node)
    } else {
      clipRefs.current.delete(clipId)
    }
  }, [])

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    const payload = readAssetDragData(event)
    const hasFiles = Array.from(event.dataTransfer?.types ?? []).includes('Files')

    if (payload && payload.assetKind !== 'audio') {
      event.preventDefault()
      setHoveredAsset(payload.assetKind)
      event.dataTransfer.dropEffect = 'copy'
      return
    }

    if (hasFiles) {
      event.preventDefault()
      setHoveredAsset('image')
      event.dataTransfer.dropEffect = 'copy'
    }
  }

  const handleDragLeave = () => {
    setHoveredAsset(null)
  }

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    const payload = readAssetDragData(event)
    const files = event.dataTransfer?.files
    setHoveredAsset(null)

    if (!project) return

    if (payload && payload.assetKind !== 'audio') {
      event.preventDefault()

      const asset = getAssetById(payload.assetKind, payload.assetId)
      if (!asset) return

      const placement = await placeAssetOnTimeline({
        project,
        asset,
        assetKind: payload.assetKind,
        startMs: currentTimeMs,
        appendClip: appendClipToTrack,
        selectClip,
      })

      if (!placement) return

      commitDuration(placement.endMs)

      if (payload.assetKind === 'image') {
        const bounds = stageRef.current?.getBoundingClientRect()
        if (!bounds) return

        const relativeX = (event.clientX - bounds.left) / stageScale
        const relativeY = (event.clientY - bounds.top) / stageScale
        const placed = getClipById(placement.clipId)
        const width = placed && placed.type === 'image' ? placed.width : 300
        const height = placed && placed.type === 'image' ? placed.height : 200
        const translateX = relativeX - width / 2
        const translateY = relativeY - height / 2

        updateClip(placement.clipId, {
          transform: { matrix: [1, 0, 0, 1, translateX, translateY] },
        })
      }

      return
    }

    if (files && files.length > 0) {
      event.preventDefault()

      const partitions = partitionFilesByType(files, {
        images: imageAssets,
        audio: audioAssets,
        subtitles: subtitleAssets,
      })

      const bounds = stageRef.current?.getBoundingClientRect()
      const relativeX = bounds ? (event.clientX - bounds.left) / stageScale : project.baseWidth / 2
      const relativeY = bounds ? (event.clientY - bounds.top) / stageScale : project.baseHeight / 2

      if (partitions.images.length > 0) {
        addImageAssets(partitions.images)

        let offset = 0
        for (const asset of partitions.images) {
          const placement = await placeAssetOnTimeline({
            project,
            asset,
            assetKind: 'image',
            startMs: Math.max(0, Math.min(DEFAULT_TIMELINE_DURATION_MS, currentTimeMs + offset)),
            appendClip: appendClipToTrack,
            selectClip,
          })

          if (placement) {
            commitDuration(placement.endMs)
            const placedClip = getClipById(placement.clipId)
            if (placedClip && placedClip.type === 'image') {
              const translateX = relativeX - placedClip.width / 2
              const translateY = relativeY - placedClip.height / 2
              updateClip(placement.clipId, {
                transform: { matrix: [1, 0, 0, 1, translateX, translateY] },
              })
            }
            offset += DEFAULT_CLIP_DURATION_MS
          }
        }
      }

      if (partitions.audio.length > 0) {
        addAudioAssets(partitions.audio)
        let offset = 0
        for (const asset of partitions.audio) {
          const placement = await placeAssetOnTimeline({
            project,
            asset,
            assetKind: 'audio',
            startMs: Math.max(0, Math.min(DEFAULT_TIMELINE_DURATION_MS, currentTimeMs + offset)),
            appendClip: appendClipToTrack,
            selectClip,
          })

          if (placement) {
            commitDuration(placement.endMs)
            offset += DEFAULT_CLIP_DURATION_MS
          }
        }
      }

      if (partitions.subtitles.length > 0) {
        addSubtitleAssets(partitions.subtitles)
        let offset = 0
        for (const asset of partitions.subtitles) {
          const placement = await placeAssetOnTimeline({
            project,
            asset,
            assetKind: 'subtitle',
            startMs: Math.max(0, Math.min(DEFAULT_TIMELINE_DURATION_MS, currentTimeMs + offset)),
            appendClip: appendClipToTrack,
            selectClip,
          })

          if (placement) {
            commitDuration(placement.endMs)
            offset += DEFAULT_CLIP_DURATION_MS
          }
        }
      }
    }
  }

  const handleSelectClip = (clipId: string) => {
    selectClip(clipId)
  }

  const handleTransform = (clipId: string, matrix: number[]) => {
    updateClip(clipId, { transform: { matrix: matrix as [number, number, number, number, number, number] } })
  }

  const handleResize = (clipId: string, width: number, height: number, matrix: number[]) => {
    updateClip(clipId, {
      width,
      height,
      transform: { matrix: matrix as [number, number, number, number, number, number] },
    })
  }

  const moveableClip = selectedClip && selectedClip.type !== 'audio' ? selectedClip : null

  if (!project) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center text-gray-500">
          <div className="text-4xl mb-2">🎬</div>
          <p>No project loaded</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full relative bg-slate-900 overflow-hidden">
      {/* Canvas Container */}
      <div
        ref={stageRef}
        className="relative mx-auto bg-white shadow-2xl rounded-lg border border-slate-800"
        style={{
          width: project.baseWidth,
          height: project.baseHeight,
          transform: `scale(${stageScale})`,
          transformOrigin: 'center center',
          backgroundImage: CANVAS_BACKGROUND_PATTERN,
          backgroundSize: '40px 40px',
          backgroundColor: '#0f172a',
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {hoveredAsset && (
          <div className="absolute inset-0 rounded-lg border-2 border-dashed border-primary-400 bg-primary-500/10 pointer-events-none" />
        )}
        {/* Active Clips */}
        {activeClips.map((clip) => {
          if (clip.type === 'text') {
            return (
              <div
                key={clip.id}
                ref={registerClipRef(clip.id)}
                data-clip-id={clip.id}
                className={`absolute cursor-pointer transition-all duration-150 ${
                  selectedClipIds.includes(clip.id) ? 'ring-2 ring-primary-500' : ''
                }`}
                style={{
                  transform: `matrix(${clip.transform.matrix.join(',')})`,
                  writingMode: clip.writingMode,
                  fontFamily: clip.style.fontFamily,
                  fontSize: clip.style.fontSize,
                  fontWeight: clip.style.fontWeight,
                  color: clip.style.color,
                  lineHeight: clip.style.lineHeight,
                  letterSpacing: clip.style.letterSpacing,
                  textShadow: clip.style.shadow.blur > 0 
                    ? `${clip.style.shadow.x}px ${clip.style.shadow.y}px ${clip.style.shadow.blur}px ${clip.style.shadow.color}`
                    : 'none',
                  WebkitTextStroke: clip.style.stroke.width > 0 
                    ? `${clip.style.stroke.width}px ${clip.style.stroke.color}`
                    : 'none'
                }}
                onClick={() => handleSelectClip(clip.id)}
              >
                {clip.text}
              </div>
            )
          }

          if (clip.type === 'image') {
            return (
              <div
                key={clip.id}
                ref={registerClipRef(clip.id)}
                data-clip-id={clip.id}
                className={`absolute cursor-pointer shadow-lg transition-all duration-150 ${
                  selectedClipIds.includes(clip.id) ? 'ring-2 ring-primary-500' : ''
                }`}
                style={{
                  transform: `matrix(${clip.transform.matrix.join(',')})`,
                  width: clip.width,
                  height: clip.height,
                }}
                onClick={() => handleSelectClip(clip.id)}
              >
                <img
                  src={clip.src}
                  alt=""
                  className="w-full h-full object-cover"
                  style={{
                    objectFit: clip.fit
                  }}
                />
              </div>
            )
          }

          return null
        })}

        {/* Moveable Overlay for selected clip */}
        {moveableClip && (
          <MoveableOverlay
            clip={moveableClip}
            target={moveableTarget}
            onTransform={(matrix) => handleTransform(moveableClip.id, matrix)}
            onResize={(size) => handleResize(moveableClip.id, size.width, size.height, size.matrix)}
          />
        )}
      </div>

      {/* Canvas Info */}
      <div className="absolute top-4 left-4 bg-slate-900/80 backdrop-blur text-white text-xs px-3 py-1 rounded-full shadow-lg">
        {project.baseWidth} × {project.baseHeight} • {project.fps}fps
      </div>

      {/* Time Display */}
      <div className="absolute top-4 right-4 bg-slate-900/80 backdrop-blur text-white text-xs px-3 py-1 rounded-full shadow-lg">
        {Math.floor(currentTimeMs / 1000)}s
      </div>

      {/* Empty State */}
      {activeClips.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-gray-500">
            <div className="text-4xl mb-2">🎬</div>
            <p>No clips at current time</p>
            <p className="text-sm">Import assets and add clips to the timeline</p>
          </div>
        </div>
      )}
    </div>
  )
}