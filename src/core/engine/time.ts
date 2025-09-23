import { MIN_TIMELINE_DURATION_MS } from '../constants'
import type { Project } from '../projectSchema'

// Time conversion utilities for video editing

export interface TimeConfig {
  fps: number
  durationMs: number
}

export function msToFrames(ms: number, fps: number): number {
  return Math.round((ms / 1000) * fps)
}

export function framesToMs(frames: number, fps: number): number {
  return (frames / fps) * 1000
}

export function msToTimecode(ms: number, fps: number): string {
  const totalFrames = msToFrames(ms, fps)
  const hours = Math.floor(totalFrames / (fps * 3600))
  const minutes = Math.floor((totalFrames % (fps * 3600)) / (fps * 60))
  const seconds = Math.floor((totalFrames % (fps * 60)) / fps)
  const frame = totalFrames % fps
  
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}:${frame.toString().padStart(2, '0')}`
}

export function timecodeToMs(timecode: string, fps: number): number {
  const parts = timecode.split(':').map(Number)
  if (parts.length !== 4) throw new Error('Invalid timecode format')
  
  const [hours, minutes, seconds, frames] = parts
  const totalFrames = hours * fps * 3600 + minutes * fps * 60 + seconds * fps + frames
  
  return framesToMs(totalFrames, fps)
}

export function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
}

export function formatTimeWithMs(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  const remainingMs = Math.floor(ms % 1000)
  
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}.${remainingMs.toString().padStart(3, '0')}`
}

export function snapToFrame(ms: number, fps: number): number {
  const frameDuration = 1000 / fps
  return Math.round(ms / frameDuration) * frameDuration
}

export function snapToGrid(ms: number, gridSizeMs: number): number {
  return Math.round(ms / gridSizeMs) * gridSizeMs
}

export function getProjectDurationMs(project: Project): number {
  let maxEnd = 0

  for (const track of project.tracks) {
    for (const clip of track.clips) {
      maxEnd = Math.max(maxEnd, clip.endMs)
    }
  }

  return Math.max(maxEnd, MIN_TIMELINE_DURATION_MS)
}
