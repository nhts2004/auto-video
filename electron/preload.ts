import { contextBridge, ipcRenderer } from 'electron'

// --------- Expose some API to the Renderer process ---------
contextBridge.exposeInMainWorld('ipcRenderer', {
  // File operations
  openProject: () => ipcRenderer.invoke('file:openProject'),
  saveProject: (project: any) => ipcRenderer.invoke('file:saveProject', project),
  importAssets: () => ipcRenderer.invoke('file:importAssets'),
  
  // SRT parsing
  parseSRT: (paths: string[]) => ipcRenderer.invoke('srt:parse', paths),
  
  // Audio analysis
  getWaveform: (path: string) => ipcRenderer.invoke('audio:waveform', path),
  
  // Rendering
  startRender: (payload: any) => ipcRenderer.invoke('render:start', payload),
  
  // Export
  exportFCPXML: (payload: any) => ipcRenderer.invoke('export:fcpxml', payload),
  
  // Event listeners
  onRenderProgress: (callback: (progress: number) => void) => {
    ipcRenderer.on('render:progress', (_, progress) => callback(progress))
  },
  onRenderDone: (callback: (path: string) => void) => {
    ipcRenderer.on('render:done', (_, path) => callback(path))
  },
  onRenderError: (callback: (error: string) => void) => {
    ipcRenderer.on('render:error', (_, error) => callback(error))
  },
  
  // Remove listeners
  removeAllListeners: (channel: string) => {
    ipcRenderer.removeAllListeners(channel)
  }
})

// Type definitions for the exposed API
declare global {
  interface Window {
    ipcRenderer: {
      openProject: () => Promise<any>
      saveProject: (project: any) => Promise<string | null>
      importAssets: () => Promise<string[]>
      parseSRT: (paths: string[]) => Promise<any[]>
      getWaveform: (path: string) => Promise<Float32Array>
      startRender: (payload: any) => Promise<any>
      exportFCPXML: (payload: any) => Promise<string | null>
      onRenderProgress: (callback: (progress: number) => void) => void
      onRenderDone: (callback: (path: string) => void) => void
      onRenderError: (callback: (error: string) => void) => void
      removeAllListeners: (channel: string) => void
    }
  }
}
