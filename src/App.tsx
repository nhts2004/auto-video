import { useState } from 'react'
import { useProjectStore } from './state/useProjectStore'
import Studio from './routes/Studio'
import Settings from './routes/Settings'

function App() {
  const [currentRoute, setCurrentRoute] = useState<'studio' | 'settings'>('studio')
  const { project } = useProjectStore()

  return (
    <div className="h-screen w-screen bg-gray-50 flex flex-col">
      {/* Top Navigation */}
      <nav className="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-semibold text-gray-900">Subtitle Composer</h1>
          {project && (
            <span className="text-sm text-gray-500">
              {project.name || 'Untitled Project'}
            </span>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setCurrentRoute('studio')}
            className={`px-3 py-1 rounded text-sm ${
              currentRoute === 'studio' 
                ? 'bg-primary-600 text-white' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Studio
          </button>
          <button
            onClick={() => setCurrentRoute('settings')}
            className={`px-3 py-1 rounded text-sm ${
              currentRoute === 'settings' 
                ? 'bg-primary-600 text-white' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Settings
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        {currentRoute === 'studio' && <Studio />}
        {currentRoute === 'settings' && <Settings />}
      </main>
    </div>
  )
}

export default App
