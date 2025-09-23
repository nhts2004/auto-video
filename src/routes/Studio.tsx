import { useCallback, useEffect, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { useProjectStore } from '../state/useProjectStore'
import { usePlaybackStore } from '../state/usePlaybackStore'
import { getProjectDurationMs } from '../core/engine/time'
import TopToolbar from '../components/Panels/TopToolbar'
import LeftAssets from '../components/Panels/LeftAssets'
import CanvasStage from '../components/CanvasStage/CanvasStage'
import RightInspector from '../components/Panels/RightInspector'
import Timeline from '../components/Timeline/Timeline'
import PlaybackTicker from '../components/Playback/PlaybackTicker'
import AudioPlayback from '../components/Playback/AudioPlayback'

const DEFAULT_TIMELINE_HEIGHT = 280
const MIN_TIMELINE_HEIGHT = 200
const MAX_TIMELINE_HEIGHT = 520

const clampTimelineHeight = (value: number) =>
  Math.min(MAX_TIMELINE_HEIGHT, Math.max(MIN_TIMELINE_HEIGHT, value))

export default function Studio() {
  const { project, createNewProject, removeClip, selectedClipIds } = useProjectStore()
  const setDuration = usePlaybackStore((state) => state.setDuration)
  const [timelineHeight, setTimelineHeight] = useState(DEFAULT_TIMELINE_HEIGHT)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const stored = Number.parseInt(localStorage.getItem('studio.timelineHeight') ?? '', 10)
    if (Number.isFinite(stored)) {
      setTimelineHeight(clampTimelineHeight(stored))
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    localStorage.setItem('studio.timelineHeight', String(timelineHeight))
  }, [timelineHeight])

  // Create a new project if none exists
  useEffect(() => {
    if (!project) {
      createNewProject()
    }
  }, [project, createNewProject])

  useEffect(() => {
    if (!project) return
    const duration = getProjectDurationMs(project)
    setDuration(duration)
  }, [project, setDuration])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Delete' && event.key !== 'Backspace') {
        return
      }

      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return
      }

      if (selectedClipIds.length === 0) {
        return
      }

      event.preventDefault()
      selectedClipIds.forEach((clipId) => removeClip(clipId))
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [removeClip, selectedClipIds])

  const beginTimelineResize = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.preventDefault()

    const pointerId = event.pointerId
    const startY = event.clientY
    const startHeight = timelineHeight

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const delta = moveEvent.clientY - startY
      setTimelineHeight(clampTimelineHeight(startHeight + delta))
    }

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      document.body.style.cursor = ''
      try {
        event.currentTarget.releasePointerCapture(pointerId)
      } catch {
        // Ignore
      }
    }

    document.body.style.cursor = 'row-resize'
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp, { once: true })
    try {
      event.currentTarget.setPointerCapture(pointerId)
    } catch {
      // Ignore
    }
  }, [timelineHeight])

  if (!project) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No Project</h2>
          <p className="text-gray-600">Create a new project to get started</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100">
      <PlaybackTicker />
      <AudioPlayback />

      {/* Top Toolbar */}
      <TopToolbar />

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Assets */}
        <div className="w-72 border-r border-slate-800 bg-slate-900/70 backdrop-blur">
          <LeftAssets />
        </div>

        {/* Center - Canvas */}
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex-1 min-h-0 bg-slate-950 relative">
            <CanvasStage />
          </div>

          <div
            className="h-3 bg-slate-900/80 border-t border-b border-slate-900 flex items-center justify-center cursor-row-resize select-none text-[10px] uppercase tracking-[0.3em] text-slate-500"
            onPointerDown={beginTimelineResize}
          >
            <span className="block h-1 w-12 rounded-full bg-slate-600" aria-hidden />
          </div>

          {/* Timeline */}
          <div
            className="border-t border-slate-900 bg-slate-950/90 min-h-[200px]"
            style={{ height: `${timelineHeight}px` }}
          >
            <Timeline />
          </div>
        </div>

        {/* Right Panel - Inspector */}
        <div className="w-72 border-l border-slate-800 bg-slate-900/70 backdrop-blur">
          <RightInspector />
        </div>
      </div>
    </div>
  )
}
