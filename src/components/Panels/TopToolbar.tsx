import { useState } from 'react'
import { exportProjectToWebVideo } from '../../core/exporters/exportWebVideo'
import { useProjectStore } from '../../state/useProjectStore'
import { usePlaybackStore } from '../../state/usePlaybackStore'

export default function TopToolbar() {
  const { project, createNewProject } = useProjectStore()
  const { isPlaying, togglePlayback, currentTimeMs, seekTo, durationMs } = usePlaybackStore()
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [exportError, setExportError] = useState<string | null>(null)

  const handleNewProject = () => {
    createNewProject()
  }

  const handleOpenProject = async () => {
    if (!window.ipcRenderer?.openProject) {
      console.warn('Open project is only available in the desktop app.')
      return
    }

    try {
      const projectData = await window.ipcRenderer.openProject()
      if (projectData) {
        // TODO: Load project data into store
        console.log('Project loaded:', projectData)
      }
    } catch (error) {
      console.error('Failed to open project:', error)
    }
  }

  const handleSaveProject = async () => {
    if (!project) return

    if (!window.ipcRenderer?.saveProject) {
      console.warn('Save project is only available in the desktop app.')
      return
    }

    try {
      const filePath = await window.ipcRenderer.saveProject(project)
      if (filePath) {
        console.log('Project saved to:', filePath)
      }
    } catch (error) {
      console.error('Failed to save project:', error)
    }
  }

  const handleImportAssets = async () => {
    if (!window.ipcRenderer?.importAssets) {
      console.warn('Use the Assets panel to import files when running in the browser.')
      return
    }

    try {
      const paths = await window.ipcRenderer.importAssets()
      if (paths.length > 0) {
        console.log('Assets imported:', paths)
        // TODO: Add assets to project
      }
    } catch (error) {
      console.error('Failed to import assets:', error)
    }
  }

  const handleExportVideo = async () => {
    if (!project || isExporting) return

    setExportError(null)
    setIsExporting(true)
    setExportProgress(0)

    try {
      const blob = await exportProjectToWebVideo({
        project,
        onProgress: (progress) => setExportProgress(progress),
      })

      const downloadUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      const slug = project.name.trim().replace(/\s+/g, '-').toLowerCase() || 'project'
      link.download = `${slug}.webm`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(downloadUrl)
    } catch (error) {
      console.error('Failed to export video:', error)
      setExportError(error instanceof Error ? error.message : 'Export failed')
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportFCPXML = async () => {
    if (!project) return

    if (!window.ipcRenderer?.exportFCPXML) {
      console.warn('FCPXML export is only available in the desktop app.')
      return
    }

    try {
      const filePath = await window.ipcRenderer.exportFCPXML({
        project,
        outPath: 'project.fcpxml'
      })
      if (filePath) {
        console.log('FCPXML exported to:', filePath)
      }
    } catch (error) {
      console.error('Failed to export FCPXML:', error)
    }
  }

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  return (
    <div className="bg-slate-900/80 backdrop-blur border-b border-slate-800 px-4 py-2 flex items-center justify-between text-slate-100 shadow-lg">
      {/* Left side - File operations */}␊
      <div className="flex items-center space-x-2">␊
        <button␊
          onClick={handleNewProject}␊
          className="btn btn-ghost text-sm text-slate-200"
        >␊
          New␊
        </button>␊
        <button␊
          onClick={handleOpenProject}␊
          className="btn btn-ghost text-sm text-slate-200"
        >␊
          Open␊
        </button>␊
        <button␊
          onClick={handleSaveProject}
          className="btn btn-ghost text-sm"
          disabled={!project}
        >
          Save
        </button>
        
        <div className="w-px h-6 bg-gray-300 mx-2" />
        
        <button
          onClick={handleImportAssets}
          className="btn btn-ghost text-sm"
        >
          Import Assets
        </button>
      </div>

      {/* Center - Playback controls */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-3">
          <button
            onClick={togglePlayback}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold shadow ${isPlaying ? 'bg-rose-500 hover:bg-rose-400' : 'bg-emerald-500 hover:bg-emerald-400'} text-white transition`}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <div className="text-xs uppercase tracking-widest text-slate-400">Time</div>
          <div className="text-sm font-mono text-slate-100 bg-slate-900/70 px-3 py-1 rounded">
            {formatTime(currentTimeMs)}
          </div>
        </div>

        <div className="w-48">
          <input
            type="range"
            min="0"
            max={Math.max(durationMs, 10_000)}
            value={currentTimeMs}
            onChange={(e) => seekTo(parseInt(e.target.value))}
            className="w-full accent-primary-500"
          />
        </div>
      </div>

      {/* Right side - Export */}
      <div className="flex items-center space-x-2">
        <div className="flex items-center space-x-2">
          {isExporting && (
            <div className="text-xs text-primary-200 font-medium bg-primary-500/20 rounded-full px-3 py-1">
              Rendering {Math.round(exportProgress * 100)}%
            </div>
          )}
          <button
            onClick={handleExportVideo}
            className="px-4 py-1.5 rounded-full text-sm font-semibold bg-primary-500 hover:bg-primary-400 text-white shadow disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!project || isExporting}
          >
            Export WebM
          </button>
        </div>
        <button
          onClick={handleExportFCPXML}
          className="btn btn-ghost text-sm text-slate-200"
          disabled={!project}
        >
          Export FCPXML
        </button>
      </div>
      {exportError && (
        <div className="absolute right-4 top-full mt-2 text-xs text-rose-300 bg-rose-900/60 border border-rose-700 rounded px-3 py-2 shadow-lg">
          {exportError}
        </div>
      )}
    </div>
  )
}