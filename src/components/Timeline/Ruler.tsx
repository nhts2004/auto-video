import { useRef, useEffect } from 'react'

interface RulerProps {
  duration: number // in milliseconds
  currentTime: number // in milliseconds
  onSeek: (timeMs: number) => void
}

export default function Ruler({ duration, currentTime, onSeek }: RulerProps) {
  const rulerRef = useRef<HTMLDivElement>(null)

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!rulerRef.current) return
    
    const rect = rulerRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const percentage = x / rect.width
    const timeMs = percentage * duration
    
    onSeek(Math.max(0, Math.min(timeMs, duration)))
  }

  // Generate tick marks
  const ticks = []
  const tickInterval = duration > 60000 ? 10000 : 5000 // 10s or 5s intervals
  
  for (let time = 0; time <= duration; time += tickInterval) {
    const percentage = (time / duration) * 100
    const isMajor = time % (tickInterval * 2) === 0
    
    ticks.push({
      time,
      percentage,
      isMajor,
      label: formatTime(time)
    })
  }

  return (
    <div 
      ref={rulerRef}
      className="relative h-full bg-gray-50 cursor-pointer"
      onClick={handleClick}
    >
      {/* Tick marks */}
      {ticks.map((tick, index) => (
        <div
          key={index}
          className="absolute top-0 h-full flex flex-col"
          style={{ left: `${tick.percentage}%` }}
        >
          <div className={`w-px h-full ${
            tick.isMajor ? 'bg-gray-400' : 'bg-gray-300'
          }`} />
          {tick.isMajor && (
            <div className="absolute top-1 left-1 text-xs text-gray-600 font-mono">
              {tick.label}
            </div>
          )}
        </div>
      ))}
      
      {/* Current time indicator */}
      <div
        className="absolute top-0 w-0.5 h-full bg-primary-500 pointer-events-none"
        style={{ left: `${(currentTime / duration) * 100}%` }}
      />
    </div>
  )
}

function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
}
