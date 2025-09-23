import { create } from 'zustand'
import { BASE_TIMELINE_MS_PER_PIXEL } from '../core/constants'

export const TIMELINE_MIN_ZOOM = 0.25
export const TIMELINE_MAX_ZOOM = 8
const ZOOM_STEP = 1.25

interface TimelineState {
  zoom: number
  readonly baseMsPerPixel: number
  setZoom: (value: number) => void
  zoomIn: () => void
  zoomOut: () => void
  resetZoom: () => void
}

const clampZoom = (value: number) => Math.min(TIMELINE_MAX_ZOOM, Math.max(TIMELINE_MIN_ZOOM, value))

export const useTimelineStore = create<TimelineState>((set) => ({
  zoom: 1,
  baseMsPerPixel: BASE_TIMELINE_MS_PER_PIXEL,
  setZoom: (value) => set({ zoom: clampZoom(value) }),
  zoomIn: () => set((state) => ({ zoom: clampZoom(state.zoom * ZOOM_STEP) })),
  zoomOut: () => set((state) => ({ zoom: clampZoom(state.zoom / ZOOM_STEP) })),
  resetZoom: () => set({ zoom: 1 }),
}))

export const getTimelineMsPerPixel = () => {
  const { zoom, baseMsPerPixel } = useTimelineStore.getState()
  return baseMsPerPixel / zoom
}
