import { useEffect, useRef } from 'react'

export default function Waveform() {
  const waveformRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // TODO: Initialize wavesurfer.js here
    // For now, just show a placeholder
    if (waveformRef.current) {
      waveformRef.current.innerHTML = `
        <div class="flex items-center justify-center h-full text-gray-400 text-sm">
          Waveform visualization will be implemented with wavesurfer.js
        </div>
      `
    }
  }, [])

  return (
    <div className="h-full bg-gray-50 border-t border-gray-200">
      <div ref={waveformRef} className="h-full" />
    </div>
  )
}
