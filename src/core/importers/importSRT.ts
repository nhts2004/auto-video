import { TextClip } from '../projectSchema'
import { parse } from 'subsrt'

type RawSubtitle = {
  start: number
  end: number
  text: string
}

export interface SRTItem {
  start: number
  end: number
  text: string
}

export function parseSRTFile(content: string): SRTItem[] {
  try {
    const subtitles = parse(content) as RawSubtitle[]
    return subtitles.map((sub) => ({
      start: sub.start,
      end: sub.end,
      text: normalizeText(sub.text)
    }))
  } catch (error) {
    console.error('Failed to parse SRT:', error)
    return []
  }
}

export function normalizeText(text: string): string {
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

export function createTextClipsFromSRT(
  srtItems: SRTItem[],
  baseWidth: number = 1000,
  baseHeight: number = 1000
): TextClip[] {
  return srtItems.map((item, index) => ({
    id: crypto.randomUUID(),
    type: 'text' as const,
    text: item.text,
    startMs: item.start,
    endMs: item.end,
    writingMode: 'horizontal-tb' as const,
    transform: {
      matrix: [
        1, 0, 0, 1,
        baseWidth / 2 - 200, // Center horizontally with some margin
        baseHeight - 150 - (index * 60) // Stack vertically from bottom
      ]
    },
    style: {
      fontFamily: 'Inter',
      fontWeight: 400,
      fontSize: 48,
      lineHeight: 1.2,
      letterSpacing: 0,
      color: '#FFFFFF',
      stroke: { width: 2, color: '#000000' },
      shadow: { x: 0, y: 2, blur: 4, color: '#00000088' }
    }
  }))
}

export async function importSRTFiles(filePaths: string[]): Promise<TextClip[]> {
  const allTextClips: TextClip[] = []
  
  for (const filePath of filePaths) {
    try {
      // In a real implementation, this would read the file
      // For now, we'll simulate with demo content
      const content = await readFileContent(filePath)
      const srtItems = parseSRTFile(content)
      const textClips = createTextClipsFromSRT(srtItems)
      allTextClips.push(...textClips)
    } catch (error) {
      console.error(`Failed to import SRT file ${filePath}:`, error)
    }
  }
  
  return allTextClips
}

// Mock function - in real implementation, this would use Node.js fs
async function readFileContent(_filePath: string): Promise<string> {
  // This is a placeholder - in the real app, this would be handled by the main process
  return `1
00:00:01,000 --> 00:00:03,000
Sample subtitle text

2
00:00:04,000 --> 00:00:07,000
Another subtitle line`
}
