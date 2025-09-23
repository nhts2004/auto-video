import { ChangeEvent, useCallback, useMemo, useRef, useState } from 'react'
import { ImportedAsset, useProjectStore } from '../../state/useProjectStore'

const IMAGE_EXTENSIONS = /\.(jpg|jpeg|png|gif|webp)$/i
const AUDIO_EXTENSIONS = /\.(mp3|wav|ogg|m4a|aac|flac|aiff|alac|opus|wma|wv)$/i
const SUBTITLE_EXTENSIONS = /\.(srt|vtt)$/i

const IMAGE_ACCEPT = '.jpg,.jpeg,.png,.gif,.webp'
const AUDIO_ACCEPT = '.mp3,.wav,.ogg,.m4a,.aac,.flac,.aiff,.alac,.opus,.wma,.wv'
const SUBTITLE_ACCEPT = '.srt,.vtt'

const electronPathToUrl = (path: string) => {
  if (path.startsWith('file://')) {
    return path
  }

  if (/^[a-zA-Z]:\\/.test(path)) {
    return `file:///${path.replace(/\\/g, '/')}`
  }

  return `file://${path}`
}

const createAssetFromPath = (path: string): ImportedAsset => {
  const name = path.split(/[/\\]/).pop() ?? path

  return {
    id: crypto.randomUUID(),
    name,
    url: electronPathToUrl(path),
    originalPath: path
  }
}

const createAssetsFromFiles = (
  files: File[],
  existingAssets: ImportedAsset[],
  filter: RegExp
) => {
  const existingKeys = new Set(
    existingAssets.map((asset) => asset.originalPath ?? `${asset.name}:${asset.size ?? asset.url}`)
  )

  const assets: ImportedAsset[] = []

  for (const file of files) {
    if (!filter.test(file.name)) {
      continue
    }

    const key = `${file.name}:${file.size}`
    if (existingKeys.has(key)) {
      continue
    }

    assets.push({
      id: crypto.randomUUID(),
      name: file.name,
      url: URL.createObjectURL(file),
      mimeType: file.type,
      size: file.size,
      file
    })
    existingKeys.add(key)
  }

  return assets
}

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

  const imageInputRef = useRef<HTMLInputElement | null>(null)
  const audioInputRef = useRef<HTMLInputElement | null>(null)
  const subtitleInputRef = useRef<HTMLInputElement | null>(null)

  const importFromElectron = useCallback(async (regex: RegExp) => {
    if (!window.ipcRenderer?.importAssets) {
      return null
    }

    try {
      const paths = await window.ipcRenderer.importAssets()
      return paths.filter((path) => regex.test(path)).map(createAssetFromPath)
    } catch (error) {
      console.error('Failed to import assets via Electron:', error)
      return null
    }
  }, [])

  const handleFileSelection = useCallback(
    (
      event: ChangeEvent<HTMLInputElement>,
      filter: RegExp,
      existing: ImportedAsset[],
      addAssets: (assets: ImportedAsset[]) => void
    ) => {
      const files = event.target.files ? Array.from(event.target.files) : []
      if (files.length === 0) {
        return
      }

      const assets = createAssetsFromFiles(files, existing, filter)
      if (assets.length > 0) {
        addAssets(assets)
      }

      event.target.value = ''
    },
    []
  )

  const handleImportImages = useCallback(async () => {
    const assets = await importFromElectron(IMAGE_EXTENSIONS)
    if (Array.isArray(assets)) {
      if (assets.length > 0) {
        addImageAssets(assets)
      }
      return
    }

    imageInputRef.current?.click()
  }, [addImageAssets, importFromElectron])

  const handleImportAudio = useCallback(async () => {
    const assets = await importFromElectron(AUDIO_EXTENSIONS)
    if (Array.isArray(assets)) {
      if (assets.length > 0) {
        addAudioAssets(assets)
      }
      return
    }

    audioInputRef.current?.click()
  }, [addAudioAssets, importFromElectron])

  const handleImportSubtitles = useCallback(async () => {
    const assets = await importFromElectron(SUBTITLE_EXTENSIONS)
    if (Array.isArray(assets)) {
      if (assets.length > 0) {
        addSubtitleAssets(assets)
        if (window.ipcRenderer?.parseSRT) {
          const paths = assets
            .map((asset) => asset.originalPath)
            .filter((path): path is string => Boolean(path))
          if (paths.length > 0) {
            try {
              await window.ipcRenderer.parseSRT(paths)
            } catch (error) {
              console.error('Failed to parse SRT files:', error)
            }
          }
        }
      }
      return
    }

    subtitleInputRef.current?.click()
  }, [addSubtitleAssets, importFromElectron])

  const humanFileSize = useCallback((size?: number) => {
    if (!size) {
      return null
    }

    const units = ['B', 'KB', 'MB', 'GB']
    let index = 0
    let value = size
    while (value >= 1024 && index < units.length - 1) {
      value /= 1024
      index += 1
    }

    const fractionDigits = value < 10 && index > 0 ? 1 : 0
    return `${value.toFixed(fractionDigits)} ${units[index]}`
  }, [])

  const renderImageAssets = useMemo(() => {
    if (imageAssets.length === 0) {
      return <div className="text-sm text-gray-500 text-center">No images imported yet</div>
    }

    return (
      <ul className="space-y-2 overflow-y-auto max-h-72 pr-1">
        {imageAssets.map((asset) => (
          <li
            key={asset.id}
            className="rounded border border-gray-200 bg-white px-3 py-2"
            title={asset.name}
          >
            <div className="flex items-center space-x-3">
              <div className="w-16 h-16 rounded overflow-hidden bg-gray-100 flex items-center justify-center">
                {asset.url ? (
                  <img
                    src={asset.url}
                    alt={asset.name}
                    className="max-h-full max-w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <span className="text-xs text-gray-400">Preview</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900 truncate">{asset.name}</div>
                <div className="text-xs text-gray-500">{humanFileSize(asset.size) ?? 'Image asset'}</div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    )
  }, [humanFileSize, imageAssets])

  const renderAudioAssets = useMemo(() => {
    if (audioAssets.length === 0) {
      return <div className="text-sm text-gray-500 text-center">No audio imported yet</div>
    }

    return (
      <ul className="space-y-2 overflow-y-auto max-h-72 pr-1">
        {audioAssets.map((asset) => (
          <li
            key={asset.id}
            className="rounded border border-gray-200 bg-white px-3 py-2"
            title={asset.name}
          >
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center text-sm font-semibold">
                ♫
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900 truncate">{asset.name}</div>
                <div className="text-xs text-gray-500">{humanFileSize(asset.size) ?? 'Audio asset'}</div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    )
  }, [audioAssets, humanFileSize])

  const renderSubtitleAssets = useMemo(() => {
    if (subtitleAssets.length === 0) {
      return <div className="text-sm text-gray-500 text-center">No subtitles imported yet</div>
    }

    return (
      <ul className="space-y-2 overflow-y-auto max-h-72 pr-1">
        {subtitleAssets.map((asset) => (
          <li
            key={asset.id}
            className="rounded border border-gray-200 bg-white px-3 py-2"
            title={asset.name}
          >
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center text-sm font-semibold">
                SRT
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900 truncate">{asset.name}</div>
                <div className="text-xs text-gray-500">{humanFileSize(asset.size) ?? 'Subtitle asset'}</div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    )
  }, [humanFileSize, subtitleAssets])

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
            {renderImageAssets}
            <input
              ref={imageInputRef}
              type="file"
              accept={IMAGE_ACCEPT}
              multiple
              className="hidden"
              onChange={(event) => handleFileSelection(event, IMAGE_EXTENSIONS, imageAssets, addImageAssets)}
            />
          </>
        )}

        {activeTab === 'audio' && (
          <>
            <button onClick={handleImportAudio} className="btn btn-primary w-full text-sm">
              Import Audio
            </button>
            {renderAudioAssets}
            <input
              ref={audioInputRef}
              type="file"
              accept={AUDIO_ACCEPT}
              multiple
              className="hidden"
              onChange={(event) => handleFileSelection(event, AUDIO_EXTENSIONS, audioAssets, addAudioAssets)}
            />
          </>
        )}

        {activeTab === 'subtitles' && (
          <>
            <button onClick={handleImportSubtitles} className="btn btn-primary w-full text-sm">
              Import Subtitles
            </button>
            {renderSubtitleAssets}
            <input
              ref={subtitleInputRef}
              type="file"
              accept={SUBTITLE_ACCEPT}
              multiple
              className="hidden"
              onChange={(event) =>
                handleFileSelection(event, SUBTITLE_EXTENSIONS, subtitleAssets, addSubtitleAssets)
              }
            />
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
