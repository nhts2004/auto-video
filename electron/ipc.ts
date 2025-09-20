// IPC channel definitions and type-safe contracts
// This file documents all IPC channels used between main and renderer processes

export interface IPCChannels {
  // File operations
  'file:openProject': {
    request: void
    response: any // Project object
  }
  'file:saveProject': {
    request: any // Project object
    response: string | null // File path
  }
  'file:importAssets': {
    request: void
    response: string[] // Asset file paths
  }
  
  // SRT parsing
  'srt:parse': {
    request: string[] // SRT file paths
    response: any[] // TextClip objects
  }
  
  // Audio analysis
  'audio:waveform': {
    request: string // Audio file path
    response: Float32Array // Waveform data
  }
  
  // Rendering
  'render:start': {
    request: {
      project: any
      outPath: string
      codec: 'h264'
      crf?: number
    }
    response: {
      success: boolean
      error?: string
    }
  }
  
  // Render events (emitted by main process)
  'render:progress': {
    data: number // Progress 0-1
  }
  'render:done': {
    data: string // Output file path
  }
  'render:error': {
    data: string // Error message
  }
  
  // Export
  'export:fcpxml': {
    request: {
      project: any
      outPath: string
    }
    response: string | null // Output file path
  }
}
