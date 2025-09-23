import { Project, ProjectZ } from '../core/projectSchema'
import type { ImportedAsset } from '../state/useProjectStore'

interface SerializedAsset {
  id: string
  name: string
  mimeType?: string
  size?: number
  originalPath?: string
  data?: string
  kind: 'image' | 'audio' | 'subtitle'
}

interface SerializedProjectFile {
  version: number
  project: Project
  assets: {
    images: SerializedAsset[]
    audio: SerializedAsset[]
    subtitles: SerializedAsset[]
  }
}

const PROJECT_FILE_VERSION = 1

const cloneProject = (project: Project): Project => {
  if (typeof structuredClone === 'function') {
    return structuredClone(project)
  }
  return JSON.parse(JSON.stringify(project)) as Project
}

const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

const serializeAsset = async (asset: ImportedAsset, kind: SerializedAsset['kind']): Promise<SerializedAsset> => {
  let data: string | undefined

  if (asset.url?.startsWith('data:')) {
    data = asset.url
  } else if (asset.file instanceof Blob) {
    data = await blobToDataUrl(asset.file)
  } else if (asset.url) {
    try {
      const response = await fetch(asset.url)
      const blob = await response.blob()
      data = await blobToDataUrl(blob)
    } catch (error) {
      console.warn('Failed to inline asset', asset.url, error)
      data = asset.url
    }
  }

  return {
    id: asset.id,
    name: asset.name,
    mimeType: asset.mimeType,
    size: asset.size,
    originalPath: asset.originalPath,
    data,
    kind,
  }
}

const deserializeAsset = (asset: SerializedAsset): ImportedAsset => ({
  id: asset.id,
  name: asset.name,
  mimeType: asset.mimeType,
  size: asset.size,
  originalPath: asset.originalPath,
  url: asset.data ?? asset.originalPath ?? '',
})

export async function serializeProjectToJSON(payload: {
  project: Project
  imageAssets: ImportedAsset[]
  audioAssets: ImportedAsset[]
  subtitleAssets: ImportedAsset[]
}): Promise<string> {
  const { project, imageAssets, audioAssets, subtitleAssets } = payload
  const projectClone = cloneProject(project)

  const serializedImages = await Promise.all(imageAssets.map((asset) => serializeAsset(asset, 'image')))
  const serializedAudio = await Promise.all(audioAssets.map((asset) => serializeAsset(asset, 'audio')))
  const serializedSubtitles = await Promise.all(subtitleAssets.map((asset) => serializeAsset(asset, 'subtitle')))

  const assetUrlMap = new Map<string, string>()
  for (const asset of [...serializedImages, ...serializedAudio, ...serializedSubtitles]) {
    if (asset.data) {
      assetUrlMap.set(asset.id, asset.data)
    }
  }

  for (const track of projectClone.tracks) {
    for (const clip of track.clips) {
      if (clip.type === 'image' || clip.type === 'audio') {
        if (clip.assetId && assetUrlMap.has(clip.assetId)) {
          clip.src = assetUrlMap.get(clip.assetId) as string
        }
      }
    }
  }

  const serialized: SerializedProjectFile = {
    version: PROJECT_FILE_VERSION,
    project: projectClone,
    assets: {
      images: serializedImages,
      audio: serializedAudio,
      subtitles: serializedSubtitles,
    },
  }

  return JSON.stringify(serialized, null, 2)
}

export async function deserializeProjectFromJSON(json: string): Promise<{
  project: Project
  assets: {
    images: ImportedAsset[]
    audio: ImportedAsset[]
    subtitles: ImportedAsset[]
  }
}> {
  const parsed = JSON.parse(json) as SerializedProjectFile
  if (!parsed || typeof parsed !== 'object' || !parsed.project) {
    throw new Error('Invalid project file')
  }

  const project = ProjectZ.parse(parsed.project)

  const images = (parsed.assets?.images ?? []).map((asset) => deserializeAsset(asset))
  const audio = (parsed.assets?.audio ?? []).map((asset) => deserializeAsset(asset))
  const subtitles = (parsed.assets?.subtitles ?? []).map((asset) => deserializeAsset(asset))

  const assetUrlMap = new Map<string, string>()
  for (const asset of [...images, ...audio, ...subtitles]) {
    if (asset.url) {
      assetUrlMap.set(asset.id, asset.url)
    }
  }

  const hydratedProject = cloneProject(project)
  for (const track of hydratedProject.tracks) {
    for (const clip of track.clips) {
      if ((clip.type === 'image' || clip.type === 'audio') && clip.assetId) {
        const mapped = assetUrlMap.get(clip.assetId)
        if (mapped) {
          clip.src = mapped
        }
      }
    }
  }

  return {
    project: hydratedProject,
    assets: {
      images,
      audio,
      subtitles,
    },
  }
}
