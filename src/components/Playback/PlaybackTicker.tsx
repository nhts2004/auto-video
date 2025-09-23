import { useEffect } from 'react'
import { usePlaybackStore } from '../../state/usePlaybackStore'

export default function PlaybackTicker() {
  const isPlaying = usePlaybackStore((state) => state.isPlaying)

  useEffect(() => {
    if (!isPlaying) return

    let frameId: number
    let last = performance.now()

    const tick = (now: number) => {
      const { currentTimeMs, durationMs, playbackRate, setCurrentTime, pause } = usePlaybackStore.getState()
      const delta = (now - last) * playbackRate
      last = now

      const next = Math.min(currentTimeMs + delta, durationMs)
      setCurrentTime(next)

      if (next >= durationMs) {
        pause()
        setCurrentTime(durationMs)
        return
      }

      frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame((now) => {
      last = now
      tick(now)
    })

    return () => cancelAnimationFrame(frameId)
  }, [isPlaying])

  return null
}
