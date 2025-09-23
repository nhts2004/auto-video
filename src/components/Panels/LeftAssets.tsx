import { ChangeEvent, useCallback, useMemo, useRef, useState } from 'react'
import { setAssetDragData } from '../../lib/dragDrop'
import { placeAssetOnTimeline } from '../../lib/placeAsset'
import { ImportedAsset, useProjectStore } from '../../state/useProjectStore'
import { usePlaybackStore } from '../../state/usePlaybackStore'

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
    appendClipToTrack,
    getAssetById,
    selectClip,
  } = useProjectStore()
  const { currentTimeMs, durationMs, setDuration } = usePlaybackStore()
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

  const handleQuickAdd = useCallback(async (assetId: string, assetKind: 'image' | 'audio' | 'subtitle') => {
    if (!project) return

    const asset = getAssetById(assetKind, assetId)
    if (!asset) return

    const placement = await placeAssetOnTimeline({
      project,
      asset,
      assetKind,
      startMs: currentTimeMs,
      appendClip: appendClipToTrack,
      selectClip,
    })

    if (placement?.endMs) {
      setDuration(Math.max(placement.endMs, durationMs))
    }
  }, [appendClipToTrack, currentTimeMs, durationMs, getAssetById, project, selectClip, setDuration])

  const renderImageAssets = useMemo(() => {
    if (imageAssets.length === 0) {
      return <div className="text-sm text-slate-500 text-center">No images imported yet</div>
    }

    return (
      <ul className="space-y-2 overflow-y-auto max-h-72 pr-1">
        {imageAssets.map((asset) => (
          <li
            key={asset.id}
            className="rounded border border-slate-700 bg-slate-800/70 px-3 py-2 shadow-sm hover:border-primary-400 hover:shadow"
            title={asset.name}
            draggable
            onDragStart={(event) => setAssetDragData(event, { assetId: asset.id, assetKind: 'image' })}
            onDoubleClick={() => handleQuickAdd(asset.id, 'image')}
          >
            <div className="flex items-center space-x-3">
              <div className="w-16 h-16 rounded overflow-hidden bg-slate-900 flex items-center justify-center">
                {asset.url ? (
                  <img
                    src={asset.url}
                    alt={asset.name}
                    className="max-h-full max-w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <span className="text-xs text-slate-500">Preview</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-100 truncate">{asset.name}</div>
                <div className="text-xs text-slate-400">{humanFileSize(asset.size) ?? 'Image asset'}</div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    )
  }, [handleQuickAdd, humanFileSize, imageAssets])

  const renderAudioAssets = useMemo(() => {
    if (audioAssets.length === 0) {
      return <div className="text-sm text-slate-500 text-center">No audio imported yet</div>
    }

    return (
      <ul className="space-y-2 overflow-y-auto max-h-72 pr-1">
        {audioAssets.map((asset) => (
          <li
            key={asset.id}
            className="rounded border border-slate-700 bg-slate-800/70 px-3 py-2 shadow-sm hover:border-primary-400 hover:shadow"
            title={asset.name}
            draggable
            onDragStart={(event) => setAssetDragData(event, { assetId: asset.id, assetKind: 'audio' })}
            onDoubleClick={() => handleQuickAdd(asset.id, 'audio')}
          >
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-300 flex items-center justify-center text-sm font-semibold">♫</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-100 truncate">{asset.name}</div>
                <div className="text-xs text-slate-400">{humanFileSize(asset.size) ?? 'Audio asset'}</div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    )
  }, [audioAssets, handleQuickAdd, humanFileSize])

  const renderSubtitleAssets = useMemo(() => {
    if (subtitleAssets.length === 0) {
      return <div className="text-sm text-slate-500 text-center">No subtitles imported yet</div>
    }

    return (
      <ul className="space-y-2 overflow-y-auto max-h-72 pr-1">
        {subtitleAssets.map((asset) => (
          <li
            key={asset.id}
            className="rounded border border-slate-700 bg-slate-800/70 px-3 py-2 shadow-sm hover:border-primary-400 hover:shadow"
            title={asset.name}
            draggable
            onDragStart={(event) => setAssetDragData(event, { assetId: asset.id, assetKind: 'subtitle' })}
            onDoubleClick={() => handleQuickAdd(asset.id, 'subtitle')}
          >
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-300 flex items-center justify-center text-sm font-semibold">SRT</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-100 truncate">{asset.name}</div>
                <div className="text-xs text-slate-400">{humanFileSize(asset.size) ?? 'Subtitle asset'}</div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    )
  }, [handleQuickAdd, humanFileSize, subtitleAssets])

  return (
    <div className="h-full flex flex-col text-slate-200">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/80">
        <h2 className="text-lg font-semibold">Assets</h2>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800">
        <button
          onClick={() => setActiveTab('images')}
          className={`flex-1 px-4 py-2 text-sm font-medium ${
            activeTab === 'images'
              ? 'text-primary-300 border-b-2 border-primary-500'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          Images
        </button>
        <button
          onClick={() => setActiveTab('audio')}
          className={`flex-1 px-4 py-2 text-sm font-medium ${
            activeTab === 'audio'
              ? 'text-primary-300 border-b-2 border-primary-500'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          Audio
        </button>
        <button
          onClick={() => setActiveTab('subtitles')}
          className={`flex-1 px-4 py-2 text-sm font-medium ${
            activeTab === 'subtitles'
              ? 'text-primary-300 border-b-2 border-primary-500'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          Subtitles
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 space-y-4 bg-slate-900/40">
        {activeTab === 'images' && (
          <>
            <button onClick={handleImportImages} className="btn btn-primary w-full text-sm">
              Import Images
            </button>
            <p className="text-xs text-slate-500">Drag assets into the canvas or timeline, or double-click to drop at the playhead.</p>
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
            <p className="text-xs text-slate-500">Drop audio into the green track to build your soundtrack.</p>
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
            <p className="text-xs text-slate-500">We’ll parse SRT captions automatically and align them with your timeline.</p>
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
        <div className="p-4 border-t border-slate-800 bg-slate-900/80">
          <div className="text-sm text-slate-400">
            <div className="font-medium text-slate-200 mb-1 uppercase tracking-widest text-xs">Project Info</div>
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
