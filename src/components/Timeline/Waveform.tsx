import { useEffect, useRef } from 'react'

interface WaveformProps {
  width: number
  msPerPixel: number
}

export default function Waveform({ width, msPerPixel }: WaveformProps) {
  const waveformRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // TODO: Initialize wavesurfer.js here
    // For now, just show a placeholder
    if (waveformRef.current) {
      waveformRef.current.innerHTML = `
        <div class="flex items-center justify-center h-full text-gray-400 text-sm">
          Waveform preview (zoom ${msPerPixel.toFixed(2)}ms/px) — wavesurfer.js integration pending
        </div>
      `
    }
  }, [msPerPixel])

  return (
    <div className="h-full bg-slate-900/60 border-t border-slate-800">
      <div ref={waveformRef} className="h-full" style={{ width: `${width}px` }} />
    </div>
  )
}
