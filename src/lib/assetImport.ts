import type { ImportedAsset } from '../state/useProjectStore'

export const IMAGE_EXTENSIONS = /\.(jpg|jpeg|png|gif|webp)$/i
export const AUDIO_EXTENSIONS = /\.(mp3|wav|ogg|m4a|aac|flac|aiff|alac|opus|wma|wv)$/i
export const SUBTITLE_EXTENSIONS = /\.(srt|vtt)$/i

export const IMAGE_ACCEPT = '.jpg,.jpeg,.png,.gif,.webp'
export const AUDIO_ACCEPT = '.mp3,.wav,.ogg,.m4a,.aac,.flac,.aiff,.alac,.opus,.wma,.wv'
export const SUBTITLE_ACCEPT = '.srt,.vtt'

export const electronPathToUrl = (path: string) => {
  if (path.startsWith('file://')) {
    return path
  }

  if (/^[a-zA-Z]:\\\\/.test(path)) {
    return `file:///${path.replace(/\\\\/g, '/')}`
  }

  return `file://${path}`
}

export const createAssetFromPath = (path: string): ImportedAsset => {
  const name = path.split(/[/\\\\]/).pop() ?? path

  return {
    id: crypto.randomUUID(),
    name,
    url: electronPathToUrl(path),
    originalPath: path
  }
}

const makeAssetKey = (asset: ImportedAsset) => {
  if (asset.originalPath) {
    return asset.originalPath
  }

  if (asset.file) {
    return `${asset.file.name}:${asset.file.size}`
  }

  if (asset.size) {
    return `${asset.name}:${asset.size}`
  }

  return asset.url
}

export const createAssetsFromFiles = (
  files: File[],
  filter: RegExp,
  existing: ImportedAsset[] = []
) => {
  const seen = new Set(existing.map(makeAssetKey))
  const assets: ImportedAsset[] = []

  for (const file of files) {
    if (!filter.test(file.name)) continue

    const key = `${file.name}:${file.size}`
    if (seen.has(key)) continue

    assets.push({
      id: crypto.randomUUID(),
      name: file.name,
      url: URL.createObjectURL(file),
      mimeType: file.type,
      size: file.size,
      file,
    })

    seen.add(key)
  }

  return assets
}

export interface PartitionedAssets {
  images: ImportedAsset[]
  audio: ImportedAsset[]
  subtitles: ImportedAsset[]
}

export const partitionFilesByType = (
  files: FileList | File[],
  existing?: {
    images?: ImportedAsset[]
    audio?: ImportedAsset[]
    subtitles?: ImportedAsset[]
  }
): PartitionedAssets => {
  const array = Array.from(files)

  return {
    images: createAssetsFromFiles(array, IMAGE_EXTENSIONS, existing?.images ?? []),
    audio: createAssetsFromFiles(array, AUDIO_EXTENSIONS, existing?.audio ?? []),
    subtitles: createAssetsFromFiles(array, SUBTITLE_EXTENSIONS, existing?.subtitles ?? []),
  }
}

export const humanFileSize = (size?: number) => {
  if (!size) return null

  const units = ['B', 'KB', 'MB', 'GB']
  let index = 0
  let value = size

  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index += 1
  }

  const fractionDigits = value < 10 && index > 0 ? 1 : 0
  return `${value.toFixed(fractionDigits)} ${units[index]}`
}
