import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { Project, TextClip, ImageClip, AudioClip, Track, createDefaultProject } from '../core/projectSchema'

interface ProjectState {
  project: Project | null
  selectedClipIds: string[]
  currentTimeMs: number
  isPlaying: boolean
  imageAssets: string[]
  audioAssets: string[]
  subtitleAssets: string[]

  // Actions
  setProject: (project: Project | null) => void
  createNewProject: () => void
  updateProject: (updates: Partial<Project>) => void

  // Asset management
  addImageAssets: (paths: string[]) => void
  addAudioAssets: (paths: string[]) => void
  addSubtitleAssets: (paths: string[]) => void

  // Clip management
  addClip: (trackId: string, clip: TextClip | ImageClip | AudioClip) => void
  updateClip: (clipId: string, updates: Partial<TextClip | ImageClip | AudioClip>) => void
  removeClip: (clipId: string) => void
  duplicateClip: (clipId: string) => void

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
  getClipsAtTime: (timeMs: number) => (TextClip | ImageClip | AudioClip)[]
}

const mergeUnique = (existing: string[], incoming: string[]) => {
  const next = new Set(existing)
  for (const path of incoming) {
    if (path) {
      next.add(path)
    }
  }
  return Array.from(next)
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

    createNewProject: () => set({
      project: createDefaultProject(),
      selectedClipIds: [],
      currentTimeMs: 0,
      isPlaying: false,
      imageAssets: [],
      audioAssets: [],
      subtitleAssets: [],
    }),

    updateProject: (updates) => set((state) => {
      if (state.project) {
        Object.assign(state.project, updates)
      }
    }),

    addImageAssets: (paths) => set((state) => {
      state.imageAssets = mergeUnique(state.imageAssets, paths)
    }),

    addAudioAssets: (paths) => set((state) => {
      state.audioAssets = mergeUnique(state.audioAssets, paths)
    }),

    addSubtitleAssets: (paths) => set((state) => {
      state.subtitleAssets = mergeUnique(state.subtitleAssets, paths)
    }),

    addClip: (trackId, clip) => set((state) => {
      if (!state.project) return

      const track = state.project.tracks.find(t => t.id === trackId)
      if (track) {
        track.clips.push(clip)
      }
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
  }))
)
