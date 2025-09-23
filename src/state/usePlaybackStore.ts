import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { DEFAULT_TIMELINE_DURATION_MS, MIN_TIMELINE_DURATION_MS } from '../core/constants'

interface PlaybackState {
  isPlaying: boolean
  currentTimeMs: number
  durationMs: number
  playbackRate: number
  volume: number
  isMuted: boolean
  
  // Actions
  play: () => void
  pause: () => void
  togglePlayback: () => void
  setCurrentTime: (time: number) => void
  setDuration: (duration: number) => void
  setPlaybackRate: (rate: number) => void
  setVolume: (volume: number) => void
  toggleMute: () => void
  seekTo: (timeMs: number) => void
  stop: () => void
}

export const usePlaybackStore = create<PlaybackState>()(
  immer((set) => ({
    isPlaying: false,
    currentTimeMs: 0,
    durationMs: DEFAULT_TIMELINE_DURATION_MS,
    playbackRate: 1,
    volume: 1,
    isMuted: false,
    
    play: () => set({ isPlaying: true }),
    
    pause: () => set({ isPlaying: false }),
    
    togglePlayback: () => set((state) => ({ isPlaying: !state.isPlaying })),
    
    setCurrentTime: (time) => set({ currentTimeMs: time }),
    
    setDuration: (duration) => set({ durationMs: Math.max(duration, MIN_TIMELINE_DURATION_MS) }),
    
    setPlaybackRate: (rate) => set({ playbackRate: rate }),
    
    setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),
    
    toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
    
    seekTo: (timeMs) => set((state) => ({
      currentTimeMs: Math.max(0, Math.min(timeMs, Math.max(state.durationMs, MIN_TIMELINE_DURATION_MS)))
    })),
    
    stop: () => set({ 
      isPlaying: false, 
      currentTimeMs: 0 
    })
  }))
)
