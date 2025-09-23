import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CANVAS_BACKGROUND_PATTERN, DEFAULT_CLIP_DURATION_MS } from '../../core/constants'
import type { AssetDragKind } from '../../lib/dragDrop'
import { readAssetDragData } from '../../lib/dragDrop'
import { placeAssetOnTimeline } from '../../lib/placeAsset'
import { useProjectStore } from '../../state/useProjectStore'
import { usePlaybackStore } from '../../state/usePlaybackStore'
import { partitionFilesByType } from '../../lib/assetImport'
import MoveableOverlay from './MoveableOverlay'

const VIEWPORT_PADDING = 24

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
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const clipRefs = useRef(new Map<string, HTMLDivElement>())
  const [moveableTarget, setMoveableTarget] = useState<HTMLElement | null>(null)
  const [hoveredAsset, setHoveredAsset] = useState<AssetDragKind | null>(null)
  const [fitScale, setFitScale] = useState(1)

  const activeClips = project ? getClipsAtTime(currentTimeMs) : []
  const selectedClip = selectedClipIds.length === 1 ? getClipById(selectedClipIds[0]) : null

  const ratioScaleX = project ? project.output.width / project.baseWidth : 1
  const ratioScaleY = project ? project.output.height / project.baseHeight : 1
  const safeScaleX = Number.isFinite(ratioScaleX) && ratioScaleX > 0 ? ratioScaleX : 1
  const safeScaleY = Number.isFinite(ratioScaleY) && ratioScaleY > 0 ? ratioScaleY : 1

  useEffect(() => {
    if (!selectedClip) {
      setMoveableTarget(null)
      return
    }

    const target = clipRefs.current.get(selectedClip.id) ?? null
    setMoveableTarget(target)
  }, [selectedClip])

  useEffect(() => {
    if (!project) return

    const computeScale = () => {
      if (!wrapperRef.current) return
      const { clientWidth, clientHeight } = wrapperRef.current
      if (clientWidth === 0 || clientHeight === 0) return

      const availableWidth = clientWidth - VIEWPORT_PADDING
      const availableHeight = clientHeight - VIEWPORT_PADDING
      const scale = Math.min(
        availableWidth / project.output.width,
        availableHeight / project.output.height,
        1,
      )
      setFitScale(scale > 0 && Number.isFinite(scale) ? scale : 1)
    }

    computeScale()
    const observer = new ResizeObserver(computeScale)
    const element = wrapperRef.current
    if (element) observer.observe(element)

    return () => {
      observer.disconnect()
    }
  }, [project])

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

  const scaleMatrixForDisplay = useCallback((matrix: number[]) => {
    const [a, b, c, d, tx, ty] = matrix
    return [
      a * safeScaleX,
      b * safeScaleY,
      c * safeScaleX,
      d * safeScaleY,
      tx * safeScaleX,
      ty * safeScaleY,
    ]
  }, [safeScaleX, safeScaleY])

  const normalizeMatrixFromDisplay = useCallback((matrix: number[]) => {
    const [a, b, c, d, tx, ty] = matrix
    return [
      a / safeScaleX,
      b / safeScaleY,
      c / safeScaleX,
      d / safeScaleY,
      tx / safeScaleX,
      ty / safeScaleY,
    ] as [number, number, number, number, number, number]
  }, [safeScaleX, safeScaleY])

  const toBaseCoordinates = useCallback((clientX: number, clientY: number) => {
    const stage = stageRef.current
    if (!stage || !project) {
      return {
        x: project ? project.baseWidth / 2 : 0,
        y: project ? project.baseHeight / 2 : 0,
      }
    }

    const bounds = stage.getBoundingClientRect()
    const safeFit = fitScale || 1
    const offsetX = (clientX - bounds.left) / safeFit
    const offsetY = (clientY - bounds.top) / safeFit

    return {
      x: offsetX / safeScaleX,
      y: offsetY / safeScaleY,
    }
  }, [fitScale, project, safeScaleX, safeScaleY])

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
        const { x, y } = toBaseCoordinates(event.clientX, event.clientY)
        const placed = getClipById(placement.clipId)
        const width = placed && placed.type === 'image' ? placed.width : 300
        const height = placed && placed.type === 'image' ? placed.height : 200
        const translateX = x - width / 2
        const translateY = y - height / 2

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

      const { x: baseX, y: baseY } = toBaseCoordinates(event.clientX, event.clientY)

      if (partitions.images.length > 0) {
        addImageAssets(partitions.images)

        let offset = 0
        for (const asset of partitions.images) {
          const placement = await placeAssetOnTimeline({
            project,
            asset,
            assetKind: 'image',
            startMs: Math.max(0, currentTimeMs + offset),
            appendClip: appendClipToTrack,
            selectClip,
          })

          if (placement) {
            commitDuration(placement.endMs)
            const placedClip = getClipById(placement.clipId)
            if (placedClip && placedClip.type === 'image') {
              const translateX = baseX - placedClip.width / 2
              const translateY = baseY - placedClip.height / 2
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
            startMs: Math.max(0, currentTimeMs + offset),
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
            startMs: Math.max(0, currentTimeMs + offset),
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
    updateClip(clipId, { transform: { matrix: normalizeMatrixFromDisplay(matrix) } })
  }

  const handleResize = (clipId: string, width: number, height: number, matrix: number[]) => {
    updateClip(clipId, {
      width,
      height,
      transform: { matrix: normalizeMatrixFromDisplay(matrix) },
    })
  }

  const moveableClip = selectedClip && selectedClip.type !== 'audio' ? selectedClip : null

  const renderClips = useMemo(() => {
    if (!project) return null

    return activeClips.map((clip) => {
      const isSelected = selectedClipIds.includes(clip.id)

      if (clip.type === 'text') {
        const displayMatrix = scaleMatrixForDisplay(clip.transform.matrix)
        return (
          <div
            key={clip.id}
            ref={registerClipRef(clip.id)}
            data-clip-id={clip.id}
            className={`absolute cursor-pointer transition-all duration-150 ${
              isSelected ? 'ring-2 ring-primary-500' : ''
            }`}
            style={{
              transform: `matrix(${displayMatrix.join(',')})`,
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
                : 'none',
              whiteSpace: 'pre-line',
            }}
            onClick={() => handleSelectClip(clip.id)}
          >
            {clip.text}
          </div>
        )
      }

      if (clip.type === 'image') {
        const displayMatrix = scaleMatrixForDisplay(clip.transform.matrix)
        return (
          <div
            key={clip.id}
            ref={registerClipRef(clip.id)}
            data-clip-id={clip.id}
            className={`absolute cursor-pointer shadow-lg transition-all duration-150 ${
              isSelected ? 'ring-2 ring-primary-500' : ''
            }`}
            style={{
              transform: `matrix(${displayMatrix.join(',')})`,
              width: clip.width,
              height: clip.height,
            }}
            onClick={() => handleSelectClip(clip.id)}
          >
            <img
              src={clip.src}
              alt=""
              className="w-full h-full object-cover"
              style={{ objectFit: clip.fit }}
            />
          </div>
        )
      }

      return null
    })
  }, [activeClips, handleSelectClip, project, registerClipRef, scaleMatrixForDisplay, selectedClipIds])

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

  const displayWidth = project.output.width * fitScale
  const displayHeight = project.output.height * fitScale

  return (
    <div
      ref={wrapperRef}
      className="h-full w-full relative bg-slate-950 flex items-center justify-center overflow-hidden"
    >
      <div
        className="relative flex items-center justify-center"
        style={{
          width: displayWidth,
          height: displayHeight,
        }}
      >
        <div
          ref={stageRef}
          className="absolute inset-0 rounded-xl border border-slate-800 shadow-2xl overflow-hidden"
          style={{
            width: project.output.width,
            height: project.output.height,
            transform: `scale(${fitScale})`,
            transformOrigin: 'top left',
            backgroundImage: CANVAS_BACKGROUND_PATTERN,
            backgroundSize: '40px 40px',
            backgroundColor: '#0f172a',
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {hoveredAsset && (
            <div className="absolute inset-0 rounded-xl border-2 border-dashed border-primary-400 bg-primary-500/10 pointer-events-none" />
          )}

          <div className="absolute inset-0">{renderClips}</div>

          {moveableClip && (
            <MoveableOverlay
              clip={moveableClip}
              target={moveableTarget}
              onTransform={(matrix) => handleTransform(moveableClip.id, matrix)}
              onResize={(size) => handleResize(moveableClip.id, size.width, size.height, size.matrix)}
            />
          )}
        </div>

      <div className="absolute top-6 left-6 bg-slate-900/80 backdrop-blur text-white text-xs px-3 py-1 rounded-full shadow-lg">
        {project.baseWidth} × {project.baseHeight} • {project.fps}fps → {project.output.width} × {project.output.height}
      </div>

      <div className="absolute top-6 right-6 bg-slate-900/80 backdrop-blur text-white text-xs px-3 py-1 rounded-full shadow-lg">
        {Math.floor(currentTimeMs / 1000)}s
      </div>

      {activeClips.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center text-gray-500">
            <div className="text-4xl mb-2">🎬</div>
            <p>No clips at current time</p>
            <p className="text-sm">Import assets and add clips to the timeline</p>
          </div>
        </div>
      )}
      </div>
    </div>
  )
}
