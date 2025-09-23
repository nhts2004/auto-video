import { useEffect } from 'react'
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

export default function Studio() {
  const { project, createNewProject } = useProjectStore()
  const setDuration = usePlaybackStore((state) => state.setDuration)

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
        <div className="w-80 border-r border-slate-800 bg-slate-900/70 backdrop-blur">
          <LeftAssets />
        </div>

        {/* Center - Canvas */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1 bg-slate-950 relative">
            <CanvasStage />
          </div>

          {/* Timeline */}
          <div className="h-64 border-t border-slate-900">
            <Timeline />
          </div>
        </div>

        {/* Right Panel - Inspector */}
        <div className="w-80 border-l border-slate-800 bg-slate-900/70 backdrop-blur">
          <RightInspector />
        </div>
      </div>
    </div>
  )
}
