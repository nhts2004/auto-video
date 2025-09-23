import { useProjectStore } from '../../state/useProjectStore'
import { usePlaybackStore } from '../../state/usePlaybackStore'

export default function TopToolbar() {
  const { project, createNewProject } = useProjectStore()
  const { isPlaying, togglePlayback, currentTimeMs, seekTo } = usePlaybackStore()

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

  const handleExportMP4 = async () => {
    if (!project) return

    if (!window.ipcRenderer?.startRender) {
      console.warn('Video export is only available in the desktop app.')
      return
    }

    try {
      const result = await window.ipcRenderer.startRender({
        project,
        outPath: 'output.mp4',
        codec: 'h264',
        crf: 18
      })
      console.log('Export started:', result)
    } catch (error) {
      console.error('Failed to start export:', error)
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
    <div className="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between">
      {/* Left side - File operations */}
      <div className="flex items-center space-x-2">
        <button
          onClick={handleNewProject}
          className="btn btn-ghost text-sm"
        >
          New
        </button>
        <button
          onClick={handleOpenProject}
          className="btn btn-ghost text-sm"
        >
          Open
        </button>
        <button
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
        <div className="flex items-center space-x-2">
          <button
            onClick={togglePlayback}
            className="btn btn-primary text-sm px-3 py-1"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          
          <div className="text-sm text-gray-600 font-mono">
            {formatTime(currentTimeMs)}
          </div>
        </div>
        
        <div className="w-32">
          <input
            type="range"
            min="0"
            max="60000"
            value={currentTimeMs}
            onChange={(e) => seekTo(parseInt(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      {/* Right side - Export */}
      <div className="flex items-center space-x-2">
        <button
          onClick={handleExportMP4}
          className="btn btn-primary text-sm"
          disabled={!project}
        >
          Export MP4
        </button>
        <button
          onClick={handleExportFCPXML}
          className="btn btn-ghost text-sm"
          disabled={!project}
        >
          Export FCPXML
        </button>
      </div>
    </div>
  )
}
