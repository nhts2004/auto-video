import { useProjectStore } from '../../state/useProjectStore'

export default function RightInspector() {
  const { selectedClipIds, getClipById } = useProjectStore()
  const selectedClip = selectedClipIds.length === 1 ? getClipById(selectedClipIds[0]) : null

  if (selectedClipIds.length === 0) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Inspector</h2>
        </div>
        <div className="flex-1 p-4">
          <div className="text-center text-gray-500">
            <div className="text-4xl mb-2">🎬</div>
            <p>Select a clip to edit its properties</p>
          </div>
        </div>
      </div>
    )
  }

  if (selectedClipIds.length > 1) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Inspector</h2>
        </div>
        <div className="flex-1 p-4">
          <div className="text-center text-gray-500">
            <div className="text-4xl mb-2">📝</div>
            <p>{selectedClipIds.length} clips selected</p>
            <p className="text-sm">Multi-selection editing coming soon</p>
          </div>
        </div>
      </div>
    )
  }

  if (!selectedClip) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Inspector</h2>
        </div>
        <div className="flex-1 p-4">
          <div className="text-center text-gray-500">
            <div className="text-4xl mb-2">❌</div>
            <p>Clip not found</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Inspector</h2>
        <div className="text-sm text-gray-500 mt-1">
          {selectedClip.type} • {selectedClip.id.slice(0, 8)}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {selectedClip.type === 'text' && (
          <div className="p-4 space-y-6">
            {/* Text Content */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Text Content
              </label>
              <textarea
                value={selectedClip.text}
                onChange={(e) => {
                  // TODO: Update clip text
                  console.log('Update text:', e.target.value)
                }}
                className="input w-full h-20 resize-none"
                placeholder="Enter text..."
              />
            </div>

            {/* Text Style */}
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Text Style</h3>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Font Size</label>
                    <input
                      type="number"
                      value={selectedClip.style.fontSize}
                      onChange={(e) => {
                        // TODO: Update font size
                        console.log('Update font size:', e.target.value)
                      }}
                      className="input text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Font Weight</label>
                    <select
                      value={selectedClip.style.fontWeight}
                      onChange={(e) => {
                        // TODO: Update font weight
                        console.log('Update font weight:', e.target.value)
                      }}
                      className="input text-sm"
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
                  <label className="block text-xs text-gray-600 mb-1">Font Family</label>
                  <input
                    type="text"
                    value={selectedClip.style.fontFamily}
                    onChange={(e) => {
                      // TODO: Update font family
                      console.log('Update font family:', e.target.value)
                    }}
                    className="input text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-600 mb-1">Text Color</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={selectedClip.style.color}
                      onChange={(e) => {
                        // TODO: Update color
                        console.log('Update color:', e.target.value)
                      }}
                      className="w-8 h-8 rounded border border-gray-300"
                    />
                    <input
                      type="text"
                      value={selectedClip.style.color}
                      onChange={(e) => {
                        // TODO: Update color
                        console.log('Update color:', e.target.value)
                      }}
                      className="input text-sm flex-1"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-gray-600 mb-1">Writing Mode</label>
                  <select
                    value={selectedClip.writingMode}
                    onChange={(e) => {
                      // TODO: Update writing mode
                      console.log('Update writing mode:', e.target.value)
                    }}
                    className="input text-sm"
                  >
                    <option value="horizontal-tb">Horizontal</option>
                    <option value="vertical-rl">Vertical</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Transform */}
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Transform</h3>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">X Position</label>
                    <input
                      type="number"
                      value={selectedClip.transform.matrix[4]}
                      onChange={(e) => {
                        // TODO: Update X position
                        console.log('Update X:', e.target.value)
                      }}
                      className="input text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Y Position</label>
                    <input
                      type="number"
                      value={selectedClip.transform.matrix[5]}
                      onChange={(e) => {
                        // TODO: Update Y position
                        console.log('Update Y:', e.target.value)
                      }}
                      className="input text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Scale X</label>
                    <input
                      type="number"
                      step="0.1"
                      value={selectedClip.transform.matrix[0]}
                      onChange={(e) => {
                        // TODO: Update scale X
                        console.log('Update scale X:', e.target.value)
                      }}
                      className="input text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Scale Y</label>
                    <input
                      type="number"
                      step="0.1"
                      value={selectedClip.transform.matrix[3]}
                      onChange={(e) => {
                        // TODO: Update scale Y
                        console.log('Update scale Y:', e.target.value)
                      }}
                      className="input text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Timing */}
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Timing</h3>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Start (ms)</label>
                    <input
                      type="number"
                      value={selectedClip.startMs}
                      onChange={(e) => {
                        // TODO: Update start time
                        console.log('Update start:', e.target.value)
                      }}
                      className="input text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">End (ms)</label>
                    <input
                      type="number"
                      value={selectedClip.endMs}
                      onChange={(e) => {
                        // TODO: Update end time
                        console.log('Update end:', e.target.value)
                      }}
                      className="input text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {selectedClip.type === 'image' && (
          <div className="p-4 space-y-6">
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Image Properties</h3>
              <div className="text-sm text-gray-500">
                <p>Source: {selectedClip.src}</p>
                <p>Fit: {selectedClip.fit}</p>
              </div>
            </div>
          </div>
        )}

        {selectedClip.type === 'audio' && (
          <div className="p-4 space-y-6">
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Audio Properties</h3>
              <div className="text-sm text-gray-500">
                <p>Source: {selectedClip.src}</p>
                <p>Gain: {selectedClip.gainDb} dB</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
