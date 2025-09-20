import { useCallback, useState } from 'react'
import { useProjectStore } from '../../state/useProjectStore'

const IMAGE_EXTENSIONS = /\.(jpg|jpeg|png|gif|webp)$/i
const AUDIO_EXTENSIONS = /\.(mp3|wav|ogg|m4a|aac|flac|aiff|alac|opus|wma|wv)$/i
const SUBTITLE_EXTENSIONS = /\.(srt|vtt)$/i

export default function LeftAssets() {
  const {
    project,
    imageAssets,
    audioAssets,
    subtitleAssets,
    addImageAssets,
    addAudioAssets,
    addSubtitleAssets,
  } = useProjectStore()
  const [activeTab, setActiveTab] = useState<'images' | 'audio' | 'subtitles'>('images')

  const importAssets = useCallback(async () => {
    try {
      return await window.ipcRenderer.importAssets()
    } catch (error) {
      console.error('Failed to import assets:', error)
      return []
    }
  }, [])

  const handleImportImages = useCallback(async () => {
    const paths = await importAssets()
    const imagePaths = paths.filter((path) => IMAGE_EXTENSIONS.test(path))
    if (imagePaths.length > 0) {
      addImageAssets(imagePaths)
    }
  }, [addImageAssets, importAssets])

  const handleImportAudio = useCallback(async () => {
    const paths = await importAssets()
    const audioPaths = paths.filter((path) => AUDIO_EXTENSIONS.test(path))
    if (audioPaths.length > 0) {
      addAudioAssets(audioPaths)
    }
  }, [addAudioAssets, importAssets])

  const handleImportSubtitles = useCallback(async () => {
    const paths = await importAssets()
    const subtitlePaths = paths.filter((path) => SUBTITLE_EXTENSIONS.test(path))
    if (subtitlePaths.length > 0) {
      addSubtitleAssets(subtitlePaths)
      try {
        await window.ipcRenderer.parseSRT(subtitlePaths)
      } catch (error) {
        console.error('Failed to parse SRT files:', error)
      }
    }
  }, [addSubtitleAssets, importAssets])

  const renderAssetList = (items: string[], emptyLabel: string) => {
    if (items.length === 0) {
      return <div className="text-sm text-gray-500 text-center">{emptyLabel}</div>
    }

    return (
      <ul className="space-y-2 overflow-y-auto max-h-72 pr-1">
        {items.map((path) => (
          <li
            key={path}
            className="rounded border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 truncate"
            title={path}
          >
            {path}
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Assets</h2>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('images')}
          className={`flex-1 px-4 py-2 text-sm font-medium ${
            activeTab === 'images'
              ? 'text-primary-600 border-b-2 border-primary-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Images
        </button>
        <button
          onClick={() => setActiveTab('audio')}
          className={`flex-1 px-4 py-2 text-sm font-medium ${
            activeTab === 'audio'
              ? 'text-primary-600 border-b-2 border-primary-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Audio
        </button>
        <button
          onClick={() => setActiveTab('subtitles')}
          className={`flex-1 px-4 py-2 text-sm font-medium ${
            activeTab === 'subtitles'
              ? 'text-primary-600 border-b-2 border-primary-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Subtitles
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 space-y-4">
        {activeTab === 'images' && (
          <>
            <button onClick={handleImportImages} className="btn btn-primary w-full text-sm">
              Import Images
            </button>
            {renderAssetList(imageAssets, 'No images imported yet')}
          </>
        )}

        {activeTab === 'audio' && (
          <>
            <button onClick={handleImportAudio} className="btn btn-primary w-full text-sm">
              Import Audio
            </button>
            {renderAssetList(audioAssets, 'No audio imported yet')}
          </>
        )}

        {activeTab === 'subtitles' && (
          <>
            <button onClick={handleImportSubtitles} className="btn btn-primary w-full text-sm">
              Import Subtitles
            </button>
            {renderAssetList(subtitleAssets, 'No subtitles imported yet')}
          </>
        )}
      </div>

      {/* Project Info */}
      {project && (
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="text-sm text-gray-600">
            <div className="font-medium text-gray-900 mb-1">Project Info</div>
            <div>FPS: {project.fps}</div>
            <div>Output: {project.output.width} × {project.output.height}</div>
            <div>Base: {project.baseWidth} × {project.baseHeight}</div>
            <div>Tracks: {project.tracks.length}</div>
          </div>
        </div>
      )}
    </div>
  )
}
