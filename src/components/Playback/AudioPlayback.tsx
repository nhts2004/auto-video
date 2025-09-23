import { useEffect, useRef } from 'react'
import { usePlaybackStore } from '../../state/usePlaybackStore'
import { useProjectStore } from '../../state/useProjectStore'
import type { AudioClip, Track } from '../../core/projectSchema'

export default function AudioPlayback() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const project = useProjectStore((state) => state.project)
  const { currentTimeMs, isPlaying, volume, isMuted, playbackRate } = usePlaybackStore((state) => ({
    currentTimeMs: state.currentTimeMs,
    isPlaying: state.isPlaying,
    volume: state.volume,
    isMuted: state.isMuted,
    playbackRate: state.playbackRate,
  }))

  useEffect(() => {
    if (!audioRef.current) {
      const element = new Audio()
      element.preload = 'auto'
      element.crossOrigin = 'anonymous'
      audioRef.current = element
    }
  }, [])

  useEffect(() => {
    const audioEl = audioRef.current
    if (!audioEl) return

    const audioTrack = project?.tracks.find(
      (track): track is Track & { kind: 'audio'; clips: AudioClip[] } => track.kind === 'audio'
    )
    const audioClips: AudioClip[] = audioTrack?.clips ?? []

    if (audioClips.length === 0) {
      audioEl.pause()
      if (audioEl.src) {
        audioEl.removeAttribute('src')
        audioEl.load()
      }
      return
    }

    const activeClip = audioClips.find(
      (clip) => currentTimeMs >= clip.startMs && currentTimeMs <= clip.endMs
    )

    if (!activeClip) {
      if (!audioEl.paused) {
        audioEl.pause()
      }
      return
    }

    if (audioEl.src !== activeClip.src) {
      audioEl.src = activeClip.src
      audioEl.load()
    }

    const clipTime = Math.max(0, (currentTimeMs - activeClip.startMs) / 1000)
    if (Math.abs(audioEl.currentTime - clipTime) > 0.1) {
      audioEl.currentTime = clipTime
    }

    audioEl.muted = isMuted
    audioEl.volume = isMuted ? 0 : volume
    audioEl.playbackRate = playbackRate

    if (isPlaying) {
      audioEl.play().catch(() => {})
    } else if (!audioEl.paused) {
      audioEl.pause()
    }
  }, [project, currentTimeMs, isPlaying, volume, isMuted, playbackRate])

  return null
}
