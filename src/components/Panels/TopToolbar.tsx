import { useRef, useState, ChangeEvent } from 'react'
import { exportProjectToWebVideo } from '../../core/exporters/exportWebVideo'
import { exportFCPXML } from '../../core/exporters/exportFCPXML'
import { useProjectStore } from '../../state/useProjectStore'
import { usePlaybackStore } from '../../state/usePlaybackStore'
import { serializeProjectToJSON, deserializeProjectFromJSON } from '../../lib/projectSerialization'

export default function TopToolbar() {
  const {
    project,
    createNewProject,
    imageAssets,
    audioAssets,
    subtitleAssets,
    loadProjectWithAssets,
  } = useProjectStore()
  const { isPlaying, togglePlayback, currentTimeMs, seekTo, durationMs } = usePlaybackStore()
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [exportError, setExportError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [ioError, setIoError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const handleNewProject = () => {
    createNewProject()
    setStatusMessage('Started a new project')
    setIoError(null)
  }

  const handleOpenProject = async () => {
    if (!window.ipcRenderer?.openProject) {
      fileInputRef.current?.click()
      return
    }

    try {
      const projectData = await window.ipcRenderer.openProject()
      if (projectData) {
        console.log('Project loaded via Electron:', projectData)
        setStatusMessage('Project loaded via desktop shell')
        setIoError(null)
      }
    } catch (error) {
      console.error('Failed to open project:', error)
      setIoError('Unable to open project file')
    }
  }

  const handleProjectFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const text = await file.text()
      const { project: loadedProject, assets } = await deserializeProjectFromJSON(text)
      loadProjectWithAssets({
        project: loadedProject,
        imageAssets: assets.images,
        audioAssets: assets.audio,
        subtitleAssets: assets.subtitles,
      })
      setStatusMessage(`Loaded project “${loadedProject.name}”`)
      setIoError(null)
    } catch (error) {
      console.error('Failed to read project file:', error)
      setIoError('Project file is invalid or corrupted')
    }
  }

  const handleSaveProject = async () => {
    if (!project) return

    if (!window.ipcRenderer?.saveProject) {
      try {
        const json = await serializeProjectToJSON({
          project,
          imageAssets,
          audioAssets,
          subtitleAssets,
        })
        const blob = new Blob([json], { type: 'application/json' })
        const slug = project.name.trim().replace(/\s+/g, '-').toLowerCase() || 'project'
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = `${slug}.json`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(link.href)
        setStatusMessage('Project JSON downloaded')
        setIoError(null)
      } catch (error) {
        console.error('Failed to serialize project:', error)
        setIoError('Could not save project JSON')
      }
      return
    }

    try {
      const filePath = await window.ipcRenderer.saveProject(project)
      if (filePath) {
        console.log('Project saved to:', filePath)
        setStatusMessage(`Saved to ${filePath}`)
        setIoError(null)
      }
    } catch (error) {
      console.error('Failed to save project:', error)
      setIoError('Could not save project')
    }
  }

  const handleImportAssets = async () => {
    if (!window.ipcRenderer?.importAssets) {
      setStatusMessage('Use the Assets panel to import files in the browser')
      return
    }

    try {
      const paths = await window.ipcRenderer.importAssets()
      if (paths.length > 0) {
        console.log('Assets imported:', paths)
        setStatusMessage(`Imported ${paths.length} assets`)
      }
    } catch (error) {
      console.error('Failed to import assets:', error)
      setIoError('Could not import assets')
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
      setStatusMessage('Video exported as WebM')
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
      try {
        const xml = await exportFCPXML({ project, outPath: 'project.fcpxml' })
        const blob = new Blob([xml], { type: 'application/xml' })
        const slug = project.name.trim().replace(/\s+/g, '-').toLowerCase() || 'project'
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = `${slug}.fcpxml`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(link.href)
        setStatusMessage('FCPXML exported')
        setIoError(null)
      } catch (error) {
        console.error('Failed to export FCPXML:', error)
        setIoError('Could not export FCPXML')
      }
      return
    }

    try {
      const filePath = await window.ipcRenderer.exportFCPXML({
        project,
        outPath: 'project.fcpxml',
      })
      if (filePath) {
        console.log('FCPXML exported to:', filePath)
        setStatusMessage(`FCPXML exported to ${filePath}`)
        setIoError(null)
      }
    } catch (error) {
      console.error('Failed to export FCPXML:', error)
      setIoError('Could not export FCPXML')
    }
  }

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  return (
    <div className="relative bg-slate-900/80 backdrop-blur border-b border-slate-800 px-4 py-2 flex items-center justify-between text-slate-100 shadow-lg">
      <div className="flex items-center space-x-2">
        <button
          onClick={handleNewProject}
          className="btn btn-ghost text-sm text-slate-200"
        >
          New
        </button>
        <button
          onClick={handleOpenProject}
          className="btn btn-ghost text-sm text-slate-200"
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

        <div className="w-px h-6 bg-gray-700 mx-2" />

        <button
          onClick={handleImportAssets}
          className="btn btn-ghost text-sm"
        >
          Import Assets
        </button>
      </div>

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

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleProjectFileChange}
      />

      {statusMessage && (
        <div className="absolute left-1/2 top-full mt-2 -translate-x-1/2 text-xs text-emerald-200 bg-emerald-900/60 border border-emerald-600 rounded px-3 py-2 shadow-lg">
          {statusMessage}
        </div>
      )}

      {(exportError || ioError) && (
        <div className="absolute right-4 top-full mt-2 text-xs text-rose-200 bg-rose-900/60 border border-rose-700 rounded px-3 py-2 shadow-lg max-w-xs">
          {exportError ?? ioError}
        </div>
      )}
    </div>
  )
}
