import { useMemo, useRef } from 'react'

interface RulerProps {
  duration: number
  currentTime: number
  msPerPixel: number
  onSeek: (timeMs: number) => void
}

const TICK_INTERVALS = [
  100,
  200,
  500,
  1_000,
  2_000,
  5_000,
  10_000,
  15_000,
  30_000,
  60_000,
  120_000,
  300_000,
  600_000,
]

export default function Ruler({ duration, currentTime, msPerPixel, onSeek }: RulerProps) {
  const rulerRef = useRef<HTMLDivElement>(null)
  const widthPx = Math.max(duration / msPerPixel, 1)

  const tickInterval = useMemo(() => {
    const approxSpacingPx = 90
    const approxInterval = approxSpacingPx * msPerPixel
    const interval = TICK_INTERVALS.find((value) => value >= approxInterval) ?? TICK_INTERVALS[TICK_INTERVALS.length - 1]
    return interval
  }, [msPerPixel])

  const majorTickInterval = tickInterval * 4

  const ticks = useMemo(() => {
    const result: Array<{ time: number; positionPx: number; isMajor: boolean }> = []
    for (let time = 0; time <= duration; time += tickInterval) {
      const positionPx = time / msPerPixel
      const isMajor = time % majorTickInterval === 0
      result.push({ time, positionPx, isMajor })
    }

    if (result[result.length - 1]?.time !== duration) {
      result.push({ time: duration, positionPx: duration / msPerPixel, isMajor: true })
    }

    return result
  }, [duration, majorTickInterval, msPerPixel, tickInterval])

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!rulerRef.current) return
    const bounds = rulerRef.current.getBoundingClientRect()
    const x = event.clientX - bounds.left
    const timeMs = x * msPerPixel
    onSeek(Math.max(0, Math.min(timeMs, duration)))
  }

  return (
    <div
      ref={rulerRef}
      className="relative h-12 bg-slate-950/90 border-b border-slate-800 cursor-pointer select-none"
      onClick={handleClick}
      style={{ width: `${widthPx}px` }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900/80 via-slate-900/40 to-transparent" />
      {ticks.map((tick) => (
        <div
          key={`${tick.time}`}
          className="absolute top-0 bottom-0 flex flex-col items-center"
          style={{ left: `${tick.positionPx}px` }}
        >
          <div
            className={`w-px ${tick.isMajor ? 'h-full bg-slate-500/70' : 'h-1/2 bg-slate-700/70'}`}
          />
          {tick.isMajor && (
            <div className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-slate-300">
              {formatTickLabel(tick.time)}
            </div>
          )}
        </div>
      ))}

      <div
        className="absolute top-0 bottom-0 w-0.5 bg-primary-400"
        style={{ left: `${currentTime / msPerPixel}px` }}
      />
    </div>
  )
}

function formatTickLabel(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours > 0) {
    return `${hours}:${remainingMinutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }

  return `${remainingMinutes}:${seconds.toString().padStart(2, '0')}`
}
