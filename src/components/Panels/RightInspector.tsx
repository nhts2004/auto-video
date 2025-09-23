import { useCallback } from 'react'
import type { AudioClip, ImageClip, TextClip } from '../../core/projectSchema'
import { useProjectStore } from '../../state/useProjectStore'

export default function RightInspector() {
  const { selectedClipIds, getClipById, updateClip } = useProjectStore()
  const selectedClip = selectedClipIds.length === 1 ? getClipById(selectedClipIds[0]) : null

  const updateSelectedClip = useCallback((updates: Partial<TextClip | ImageClip | AudioClip>) => {
    if (!selectedClip) return
    updateClip(selectedClip.id, updates)
  }, [selectedClip, updateClip])

  if (selectedClipIds.length === 0) {
    return (
      <div className="h-full flex flex-col text-slate-200">
        <div className="p-4 border-b border-slate-800 bg-slate-900/80">
          <h2 className="text-lg font-semibold">Inspector</h2>
        </div>
        <div className="flex-1 p-6">
          <div className="text-center text-slate-500 space-y-2">
            <div className="text-4xl">🎬</div>
            <p className="text-sm">Select a layer in the canvas or timeline to reveal its controls.</p>
          </div>
        </div>
      </div>
    )
  }

  if (selectedClipIds.length > 1) {
    return (
      <div className="h-full flex flex-col text-slate-200">
        <div className="p-4 border-b border-slate-800 bg-slate-900/80">
          <h2 className="text-lg font-semibold">Inspector</h2>
        </div>
        <div className="flex-1 p-6">
          <div className="text-center text-slate-500 space-y-2">
            <div className="text-4xl">📝</div>
            <p className="font-medium">{selectedClipIds.length} clips selected</p>
            <p className="text-sm">Multi-selection editing is on the roadmap.</p>
          </div>
        </div>
      </div>
    )
  }

  if (!selectedClip) {
    return (
      <div className="h-full flex flex-col text-slate-200">
        <div className="p-4 border-b border-slate-800 bg-slate-900/80">
          <h2 className="text-lg font-semibold">Inspector</h2>
        </div>
        <div className="flex-1 p-6">
          <div className="text-center text-slate-500 space-y-2">
            <div className="text-4xl">❌</div>
            <p className="font-medium">Clip not found</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col text-slate-200">
      <div className="p-4 border-b border-slate-800 bg-slate-900/80">
        <h2 className="text-lg font-semibold">Inspector</h2>
        <div className="text-sm text-slate-400 mt-1">
          {selectedClip.type.toUpperCase()} • {selectedClip.id.slice(0, 8)}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-900/40">
        {selectedClip.type === 'text' && (
          <div className="p-6 space-y-6">
            {/* Text Content */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Text Content
              </label>
              <textarea
                value={selectedClip.text}
                onChange={(e) => updateSelectedClip({ text: e.target.value })}
                className="input w-full h-24 resize-none bg-slate-800/80 border border-slate-700 text-slate-100"
                placeholder="Enter text..."
              />
            </div>

            {/* Text Style */}
            <div>
              <h3 className="text-sm font-semibold text-slate-300 mb-3 uppercase tracking-widest">Text Style</h3>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 uppercase">Font Size</label>
                    <input
                      type="number"
                      value={selectedClip.style.fontSize}
                      onChange={(e) => updateSelectedClip({
                        style: {
                          ...selectedClip.style,
                          fontSize: parseInt(e.target.value, 10) || 0,
                        },
                      })}
                      className="input text-sm bg-slate-800/80 border border-slate-700 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 uppercase">Font Weight</label>
                    <select
                      value={selectedClip.style.fontWeight}
                      onChange={(e) => updateSelectedClip({
                        style: {
                          ...selectedClip.style,
                          fontWeight: e.target.value as TextClip['style']['fontWeight'],
                        },
                      })}
                      className="input text-sm bg-slate-800/80 border border-slate-700 text-slate-100"
                    >
                      <option value="300">Light</option>
                      <option value="400">Normal</option>
                      <option value="500">Medium</option>
                      <option value="600">Semi Bold</option>
                      <option value="700">Bold</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1 uppercase">Font Family</label>
                  <input
                    type="text"
                    value={selectedClip.style.fontFamily}
                    onChange={(e) => updateSelectedClip({
                      style: {
                        ...selectedClip.style,
                        fontFamily: e.target.value,
                      },
                    })}
                    className="input text-sm bg-slate-800/80 border border-slate-700 text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1 uppercase">Text Color</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={selectedClip.style.color}
                      onChange={(e) => updateSelectedClip({
                        style: {
                          ...selectedClip.style,
                          color: e.target.value,
                        },
                      })}
                      className="w-9 h-9 rounded border border-slate-600 bg-slate-900"
                    />
                    <input
                      type="text"
                      value={selectedClip.style.color}
                      onChange={(e) => updateSelectedClip({
                        style: {
                          ...selectedClip.style,
                          color: e.target.value,
                        },
                      })}
                      className="input text-sm flex-1 bg-slate-800/80 border border-slate-700 text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1 uppercase">Writing Mode</label>
                  <select
                    value={selectedClip.writingMode}
                    onChange={(e) => updateSelectedClip({ writingMode: e.target.value as TextClip['writingMode'] })}
                    className="input text-sm bg-slate-800/80 border border-slate-700 text-slate-100"
                  >
                    <option value="horizontal-tb">Horizontal</option>
                    <option value="vertical-rl">Vertical</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Transform */}
            <div>
              <h3 className="text-sm font-semibold text-slate-300 mb-3 uppercase tracking-widest">Transform</h3>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 uppercase">X Position</label>
                    <input
                      type="number"
                      value={selectedClip.transform.matrix[4]}
                      onChange={(e) => {
                        const matrix = [...selectedClip.transform.matrix]
                        matrix[4] = parseFloat(e.target.value) || 0
                        updateSelectedClip({ transform: { matrix: matrix as [number, number, number, number, number, number] } })
                      }}
                      className="input text-sm bg-slate-800/80 border border-slate-700 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 uppercase">Y Position</label>
                    <input
                      type="number"
                      value={selectedClip.transform.matrix[5]}
                      onChange={(e) => {
                        const matrix = [...selectedClip.transform.matrix]
                        matrix[5] = parseFloat(e.target.value) || 0
                        updateSelectedClip({ transform: { matrix: matrix as [number, number, number, number, number, number] } })
                      }}
                      className="input text-sm bg-slate-800/80 border border-slate-700 text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 uppercase">Scale X</label>
                    <input
                      type="number"
                      step="0.1"
                      value={selectedClip.transform.matrix[0]}
                      onChange={(e) => {
                        const matrix = [...selectedClip.transform.matrix]
                        matrix[0] = parseFloat(e.target.value) || 1
                        updateSelectedClip({ transform: { matrix: matrix as [number, number, number, number, number, number] } })
                      }}
                      className="input text-sm bg-slate-800/80 border border-slate-700 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 uppercase">Scale Y</label>
                    <input
                      type="number"
                      step="0.1"
                      value={selectedClip.transform.matrix[3]}
                      onChange={(e) => {
                        const matrix = [...selectedClip.transform.matrix]
                        matrix[3] = parseFloat(e.target.value) || 1
                        updateSelectedClip({ transform: { matrix: matrix as [number, number, number, number, number, number] } })
                      }}
                      className="input text-sm bg-slate-800/80 border border-slate-700 text-slate-100"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Timing */}
            <div>
              <h3 className="text-sm font-semibold text-slate-300 mb-3 uppercase tracking-widest">Timing</h3>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 uppercase">Start (ms)</label>
                    <input
                      type="number"
                      value={selectedClip.startMs}
                      onChange={(e) => updateSelectedClip({ startMs: parseInt(e.target.value, 10) || 0 })}
                      className="input text-sm bg-slate-800/80 border border-slate-700 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 uppercase">End (ms)</label>
                    <input
                      type="number"
                      value={selectedClip.endMs}
                      onChange={(e) => updateSelectedClip({ endMs: parseInt(e.target.value, 10) || 0 })}
                      className="input text-sm bg-slate-800/80 border border-slate-700 text-slate-100"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {selectedClip.type === 'image' && (
          <div className="p-6 space-y-6">
            <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-widest">Image Properties</h3>
            <div className="space-y-2 text-sm text-slate-400">
              <p className="truncate">Source: {selectedClip.src}</p>
              <label className="block text-xs uppercase text-slate-500">Object Fit</label>
              <select
                value={selectedClip.fit}
                onChange={(e) => updateSelectedClip({ fit: e.target.value as ImageClip['fit'] })}
                className="input text-sm bg-slate-800/80 border border-slate-700 text-slate-100"
              >
                <option value="cover">Cover</option>
                <option value="contain">Contain</option>
                <option value="fill">Fill</option>
              </select>
            </div>
          </div>
        )}

        {selectedClip.type === 'audio' && (
          <div className="p-6 space-y-6">
            <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-widest">Audio Properties</h3>
            <div className="space-y-2 text-sm text-slate-400">
              <p className="truncate">Source: {selectedClip.src}</p>
              <label className="block text-xs uppercase text-slate-500">Gain (dB)</label>
              <input
                type="number"
                value={selectedClip.gainDb}
                onChange={(e) => updateSelectedClip({ gainDb: parseFloat(e.target.value) || 0 })}
                className="input text-sm bg-slate-800/80 border border-slate-700 text-slate-100"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
