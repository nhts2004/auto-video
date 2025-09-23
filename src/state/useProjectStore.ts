import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { Project, TextClip, ImageClip, AudioClip, Track, createDefaultProject } from '../core/projectSchema'

export interface ImportedAsset {
  id: string
  name: string
  url: string
  mimeType?: string
  size?: number
  file?: File
  originalPath?: string
}

const getAssetKey = (asset: ImportedAsset) => {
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

const revokeAssetUrls = (assets: ImportedAsset[]) => {
  if (typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') {
    return
  }

  for (const asset of assets) {
    if (asset.url.startsWith('blob:')) {
      URL.revokeObjectURL(asset.url)
    }
  }
}

interface ProjectState {
  project: Project | null
  selectedClipIds: string[]
  currentTimeMs: number
  isPlaying: boolean
  imageAssets: ImportedAsset[]
  audioAssets: ImportedAsset[]
  subtitleAssets: ImportedAsset[]

  // Actions
  setProject: (project: Project | null) => void
  createNewProject: () => void
  updateProject: (updates: Partial<Project>) => void

  // Asset management
  addImageAssets: (assets: ImportedAsset[]) => void
  addAudioAssets: (assets: ImportedAsset[]) => void
  addSubtitleAssets: (assets: ImportedAsset[]) => void
  loadProjectWithAssets: (payload: {
    project: Project
    imageAssets?: ImportedAsset[]
    audioAssets?: ImportedAsset[]
    subtitleAssets?: ImportedAsset[]
  }) => void

  // Clip management
  addClip: (trackId: string, clip: TextClip | ImageClip | AudioClip) => void
  updateClip: (clipId: string, updates: Partial<TextClip | ImageClip | AudioClip>) => void
  removeClip: (clipId: string) => void
  duplicateClip: (clipId: string) => void
  appendClipToTrack: (kind: Track['kind'], clip: TextClip | ImageClip | AudioClip) => void

  // Track management
  addTrack: (track: Omit<Track, 'id'>) => void
  removeTrack: (trackId: string) => void
  updateTrack: (trackId: string, updates: Partial<Track>) => void

  // Selection
  selectClip: (clipId: string) => void
  selectClips: (clipIds: string[]) => void
  clearSelection: () => void
  toggleClipSelection: (clipId: string) => void

  // Playback
  setCurrentTime: (time: number) => void
  play: () => void
  pause: () => void
  togglePlayback: () => void
  seekTo: (timeMs: number) => void

  // Utility
  getClipById: (clipId: string) => TextClip | ImageClip | AudioClip | null
  getTrackById: (trackId: string) => Track | null
  findTrackByKind: (kind: Track['kind']) => Track | null
  getClipsAtTime: (timeMs: number) => (TextClip | ImageClip | AudioClip)[]
  getAssetById: (kind: 'image' | 'audio' | 'subtitle', assetId: string) => ImportedAsset | null
}

const mergeUniqueAssets = (existing: ImportedAsset[], incoming: ImportedAsset[]) => {
  const seen = new Set(existing.map(getAssetKey))
  const result = existing.slice()

  for (const asset of incoming) {
    const key = getAssetKey(asset)
    if (seen.has(key)) {
      continue
    }

    result.push(asset)
    seen.add(key)
  }

  return result
}

export const useProjectStore = create<ProjectState>()(
  immer((set, get) => ({
    project: null,
    selectedClipIds: [],
    currentTimeMs: 0,
    isPlaying: false,
    imageAssets: [],
    audioAssets: [],
    subtitleAssets: [],

    setProject: (project) => set({ project }),

    createNewProject: () => set((state) => {
      revokeAssetUrls(state.imageAssets)
      revokeAssetUrls(state.audioAssets)
      revokeAssetUrls(state.subtitleAssets)

      state.project = createDefaultProject()
      state.selectedClipIds = []
      state.currentTimeMs = 0
      state.isPlaying = false
      state.imageAssets = []
      state.audioAssets = []
      state.subtitleAssets = []
    }),

    updateProject: (updates) => set((state) => {
      if (state.project) {
        Object.assign(state.project, updates)
      }
    }),

    addImageAssets: (assets) => set((state) => {
      state.imageAssets = mergeUniqueAssets(state.imageAssets, assets)
    }),

    addAudioAssets: (assets) => set((state) => {
      state.audioAssets = mergeUniqueAssets(state.audioAssets, assets)
    }),

    addSubtitleAssets: (assets) => set((state) => {
      state.subtitleAssets = mergeUniqueAssets(state.subtitleAssets, assets)
    }),

    loadProjectWithAssets: ({ project, imageAssets = [], audioAssets = [], subtitleAssets = [] }) => set((state) => {
      revokeAssetUrls(state.imageAssets)
      revokeAssetUrls(state.audioAssets)
      revokeAssetUrls(state.subtitleAssets)

      state.project = project
      state.selectedClipIds = []
      state.currentTimeMs = 0
      state.isPlaying = false
      state.imageAssets = imageAssets
      state.audioAssets = audioAssets
      state.subtitleAssets = subtitleAssets
    }),

    addClip: (trackId, clip) => set((state) => {
      if (!state.project) return

      const track = state.project.tracks.find(t => t.id === trackId)
      if (track) {
        track.clips.push(clip)
      }
    }),

    appendClipToTrack: (kind, clip) => set((state) => {
      if (!state.project) return

      const track = state.project.tracks.find((t) => t.kind === kind)
      if (!track) return

      track.clips.push(clip)
    }),

    updateClip: (clipId, updates) => set((state) => {
      if (!state.project) return

      for (const track of state.project.tracks) {
        const clip = track.clips.find(c => c.id === clipId)
        if (clip) {
          Object.assign(clip, updates)
          break
        }
      }
    }),

    removeClip: (clipId) => set((state) => {
      if (!state.project) return

      for (const track of state.project.tracks) {
        const index = track.clips.findIndex(c => c.id === clipId)
        if (index !== -1) {
          track.clips.splice(index, 1)
          break
        }
      }

      state.selectedClipIds = state.selectedClipIds.filter(id => id !== clipId)
    }),

    duplicateClip: (clipId) => set((state) => {
      if (!state.project) return

      for (const track of state.project.tracks) {
        const clip = track.clips.find(c => c.id === clipId)
        if (clip) {
          const duplicatedClip = {
            ...clip,
            id: crypto.randomUUID(),
            startMs: clip.startMs + 1000,
            endMs: clip.endMs + 1000,
          }
          track.clips.push(duplicatedClip)
          break
        }
      }
    }),

    addTrack: (track) => set((state) => {
      if (!state.project) return

      const newTrack: Track = {
        ...track,
        id: crypto.randomUUID(),
      }
      state.project.tracks.push(newTrack)
    }),

    removeTrack: (trackId) => set((state) => {
      if (!state.project) return

      const index = state.project.tracks.findIndex(t => t.id === trackId)
      if (index !== -1) {
        state.project.tracks.splice(index, 1)
      }
    }),

    updateTrack: (trackId, updates) => set((state) => {
      if (!state.project) return

      const track = state.project.tracks.find(t => t.id === trackId)
      if (track) {
        Object.assign(track, updates)
      }
    }),

    selectClip: (clipId) => set({ selectedClipIds: [clipId] }),

    selectClips: (clipIds) => set({ selectedClipIds: clipIds }),

    clearSelection: () => set({ selectedClipIds: [] }),

    toggleClipSelection: (clipId) => set((state) => {
      const index = state.selectedClipIds.indexOf(clipId)
      if (index === -1) {
        state.selectedClipIds.push(clipId)
      } else {
        state.selectedClipIds.splice(index, 1)
      }
    }),

    setCurrentTime: (time) => set({ currentTimeMs: time }),

    play: () => set({ isPlaying: true }),

    pause: () => set({ isPlaying: false }),

    togglePlayback: () => set((state) => ({ isPlaying: !state.isPlaying })),

    seekTo: (timeMs) => set({ currentTimeMs: timeMs }),

    getClipById: (clipId) => {
      const state = get()
      if (!state.project) return null

      for (const track of state.project.tracks) {
        const clip = track.clips.find(c => c.id === clipId)
        if (clip) return clip
      }
      return null
    },

    getTrackById: (trackId) => {
      const state = get()
      if (!state.project) return null

      return state.project.tracks.find(t => t.id === trackId) || null
    },

    findTrackByKind: (kind) => {
      const state = get()
      if (!state.project) return null

      return state.project.tracks.find((track) => track.kind === kind) || null
    },

    getClipsAtTime: (timeMs) => {
      const state = get()
      if (!state.project) return []

      const clips: (TextClip | ImageClip | AudioClip)[] = []
      for (const track of state.project.tracks) {
        for (const clip of track.clips) {
          if (timeMs >= clip.startMs && timeMs <= clip.endMs) {
            clips.push(clip)
          }
        }
      }
      return clips
    },

    getAssetById: (kind, assetId) => {
      const state = get()

      if (kind === 'image') {
        return state.imageAssets.find((asset) => asset.id === assetId) ?? null
      }

      if (kind === 'audio') {
        return state.audioAssets.find((asset) => asset.id === assetId) ?? null
      }

      return state.subtitleAssets.find((asset) => asset.id === assetId) ?? null
    },
  }))
)
