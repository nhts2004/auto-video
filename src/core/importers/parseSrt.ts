interface ParsedCue {
  startMs: number
  endMs: number
  text: string
}

const TIMECODE_REGEX = /(\d{2}):(\d{2}):(\d{2}),?(\d{0,3})/g

const timecodeToMs = (code: string) => {
  TIMECODE_REGEX.lastIndex = 0
  const match = TIMECODE_REGEX.exec(code)
  if (!match) return 0

  const [, hh, mm, ss, ms = '0'] = match
  return (
    parseInt(hh, 10) * 3_600_000 +
    parseInt(mm, 10) * 60_000 +
    parseInt(ss, 10) * 1_000 +
    parseInt(ms.padEnd(3, '0'), 10)
  )
}

const cleanText = (raw: string) =>
  raw
    .replace(/<[^>]+>/g, '')
    .replace(/\{\\an\d+\}/g, '')
    .replace(/\r/g, '')
    .trim()

export const parseSrt = (input: string): ParsedCue[] => {
  const blocks = input
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)

  const cues: ParsedCue[] = []

  for (const block of blocks) {
    const lines = block.split(/\n/).filter(Boolean)
    if (lines.length < 2) continue

    // Remove numeric counter if present
    if (/^\d+$/.test(lines[0])) {
      lines.shift()
    }

    const timeMatch = lines.shift()?.split(/ --> /)
    if (!timeMatch || timeMatch.length !== 2) continue

    const [start, end] = timeMatch
    const text = cleanText(lines.join('\n'))

    cues.push({
      startMs: timecodeToMs(start),
      endMs: timecodeToMs(end),
      text,
    })
  }

  return cues
}

export type { ParsedCue }
