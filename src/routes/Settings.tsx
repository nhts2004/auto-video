import { useState } from 'react'
import { useProjectStore } from '../state/useProjectStore'

export default function Settings() {
  const { project, updateProject } = useProjectStore()
  const [settings, setSettings] = useState({
    fps: project?.fps || 30,
    outputWidth: project?.output.width || 1920,
    outputHeight: project?.output.height || 1080,
    baseWidth: project?.baseWidth || 1000,
    baseHeight: project?.baseHeight || 1000,
  })

  const handleSave = () => {
    if (project) {
      updateProject({
        fps: settings.fps,
        output: {
          width: settings.outputWidth,
          height: settings.outputHeight
        },
        baseWidth: settings.baseWidth,
        baseHeight: settings.baseHeight
      })
    }
  }

  const presets = [
    { name: '16:9 HD', width: 1920, height: 1080 },
    { name: '16:9 4K', width: 3840, height: 2160 },
    { name: '9:16 Mobile', width: 1080, height: 1920 },
    { name: '1:1 Square', width: 1080, height: 1080 },
  ]

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Project Settings</h1>
      
      <div className="space-y-6">
        {/* Project Info */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Project Information</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Project Name
              </label>
              <input
                type="text"
                value={project?.name || ''}
                onChange={(e) => updateProject({ name: e.target.value })}
                className="input w-full"
              />
            </div>
          </div>
        </div>

        {/* Output Settings */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Output Settings</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Width
                </label>
                <input
                  type="number"
                  value={settings.outputWidth}
                  onChange={(e) => setSettings({ ...settings, outputWidth: parseInt(e.target.value) || 1920 })}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Height
                </label>
                <input
                  type="number"
                  value={settings.outputHeight}
                  onChange={(e) => setSettings({ ...settings, outputHeight: parseInt(e.target.value) || 1080 })}
                  className="input w-full"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Frame Rate (FPS)
              </label>
              <input
                type="number"
                value={settings.fps}
                onChange={(e) => setSettings({ ...settings, fps: parseInt(e.target.value) || 30 })}
                className="input w-full"
                min="1"
                max="120"
              />
            </div>
          </div>
        </div>

        {/* Presets */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Presets</h2>
          <div className="grid grid-cols-2 gap-2">
            {presets.map((preset) => (
              <button
                key={preset.name}
                onClick={() => setSettings({
                  ...settings,
                  outputWidth: preset.width,
                  outputHeight: preset.height
                })}
                className="btn btn-ghost text-left p-3 border border-gray-200 rounded hover:bg-gray-50"
              >
                <div className="font-medium text-gray-900">{preset.name}</div>
                <div className="text-sm text-gray-500">{preset.width} × {preset.height}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Base Canvas Settings */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Base Canvas Settings</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Base Width
                </label>
                <input
                  type="number"
                  value={settings.baseWidth}
                  onChange={(e) => setSettings({ ...settings, baseWidth: parseInt(e.target.value) || 1000 })}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Base Height
                </label>
                <input
                  type="number"
                  value={settings.baseHeight}
                  onChange={(e) => setSettings({ ...settings, baseHeight: parseInt(e.target.value) || 1000 })}
                  className="input w-full"
                />
              </div>
            </div>
            <p className="text-sm text-gray-500">
              Base canvas dimensions for logical coordinate system. All elements are positioned relative to these dimensions.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-3">
          <button
            onClick={() => setSettings({
              fps: project?.fps || 30,
              outputWidth: project?.output.width || 1920,
              outputHeight: project?.output.height || 1080,
              baseWidth: project?.baseWidth || 1000,
              baseHeight: project?.baseHeight || 1000,
            })}
            className="btn btn-secondary"
          >
            Reset
          </button>
          <button
            onClick={handleSave}
            className="btn btn-primary"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  )
}
