// SRT text normalization utilities

export function normalizeSRTText(text: string): string {
  // Remove HTML tags
  text = text.replace(/<[^>]*>/g, '')
  
  // Remove SSA/ASS tags like {\an8}
  text = text.replace(/\{[^}]*\}/g, '')
  
  // Normalize line breaks
  text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  
  // Join multiple lines with space
  text = text.replace(/\n/g, ' ')
  
  // Clean up extra whitespace
  text = text.replace(/\s+/g, ' ').trim()
  
  return text
}

export function cleanSRTContent(content: string): string {
  // Remove BOM if present
  content = content.replace(/^\uFEFF/, '')
  
  // Normalize line endings
  content = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  
  // Remove empty lines at start/end
  content = content.trim()
  
  return content
}

export function parseSRTTimecode(timecode: string): { start: number; end: number } {
  // Parse format: 00:00:01,000 --> 00:00:03,000
  const parts = timecode.split(' --> ')
  if (parts.length !== 2) {
    throw new Error('Invalid SRT timecode format')
  }
  
  const start = parseTimecode(parts[0])
  const end = parseTimecode(parts[1])
  
  return { start, end }
}

function parseTimecode(timecode: string): number {
  // Parse format: 00:00:01,000
  const match = timecode.match(/(\d{2}):(\d{2}):(\d{2}),(\d{3})/)
  if (!match) {
    throw new Error('Invalid timecode format')
  }
  
  const [, hours, minutes, seconds, milliseconds] = match
  return (
    parseInt(hours) * 3600000 +
    parseInt(minutes) * 60000 +
    parseInt(seconds) * 1000 +
    parseInt(milliseconds)
  )
}

export function formatSRTTimecode(ms: number): string {
  const hours = Math.floor(ms / 3600000)
  const minutes = Math.floor((ms % 3600000) / 60000)
  const seconds = Math.floor((ms % 60000) / 1000)
  const milliseconds = ms % 1000
  
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')},${milliseconds.toString().padStart(3, '0')}`
}

export function validateSRTContent(content: string): boolean {
  // Basic SRT validation
  const lines = content.split('\n')
  let i = 0
  
  while (i < lines.length) {
    // Check for subtitle number
    if (!/^\d+$/.test(lines[i])) {
      return false
    }
    i++
    
    // Check for timecode
    if (i >= lines.length || !lines[i].includes(' --> ')) {
      return false
    }
    i++
    
    // Skip subtitle text lines
    while (i < lines.length && lines[i].trim() !== '') {
      i++
    }
    
    // Skip empty line
    if (i < lines.length && lines[i].trim() === '') {
      i++
    }
  }
  
  return true
}
