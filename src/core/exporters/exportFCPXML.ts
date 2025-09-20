// FCPXML export for Final Cut Pro / DaVinci Resolve compatibility

import { create } from 'xmlbuilder2'
import { Project, TextClip, ImageClip, AudioClip } from '../projectSchema'

export interface FCPXMLExportConfig {
  project: Project
  outPath: string
}

export async function exportFCPXML(config: FCPXMLExportConfig): Promise<string> {
  const { project, outPath } = config
  
  // Create FCPXML document
  const doc = create({ version: '1.0', encoding: 'UTF-8' })
    .ele('fcpxml', { version: '1.9' })
    .ele('resources')
    .ele('format', {
      id: 'r1',
      name: 'FFVideoFormat1080p30',
      frameDuration: `${project.fps}/1s`,
      width: project.output.width,
      height: project.output.height,
      colorSpace: 'Rec. 709'
    })
    .up()
    .up()
    .ele('library')
    .ele('event', { name: project.name })
    .ele('project', { name: project.name })
    .ele('sequence', {
      format: 'r1',
      tcStart: '0s',
      tcFormat: 'NDF'
    })
    .ele('spine')

  // Add clips to timeline
  for (const track of project.tracks) {
    for (const clip of track.clips) {
      if (clip.type === 'text') {
        addTextClip(doc, clip as TextClip)
      } else if (clip.type === 'image') {
        addImageClip(doc, clip as ImageClip)
      } else if (clip.type === 'audio') {
        addAudioClip(doc, clip as AudioClip)
      }
    }
  }

  doc.up() // spine
  doc.up() // sequence
  doc.up() // project
  doc.up() // event
  doc.up() // library
  doc.up() // fcpxml

  // Write to file (in real implementation)
  console.log('FCPXML generated:', outPath)
  console.log(doc.end({ prettyPrint: true }))
  
  return outPath
}

function addTextClip(doc: any, clip: TextClip) {
  const startTime = formatTimecode(clip.startMs)
  const duration = formatTimecode(clip.endMs - clip.startMs)
  
  doc.ele('title', {
    name: 'Basic Title',
    start: startTime,
    duration: duration
  })
  .ele('text')
  .ele('text-style', {
    ref: 'ts1'
  })
  .txt(clip.text)
  .up()
  .up()
  .ele('text-style-def', {
    id: 'ts1',
    font: clip.style.fontFamily,
    fontSize: clip.style.fontSize,
    fontFace: 'Regular',
    fontColor: clip.style.color,
    alignment: 'center'
  })
  .up()
}

function addImageClip(doc: any, clip: ImageClip) {
  const startTime = formatTimecode(clip.startMs)
  const duration = formatTimecode(clip.endMs - clip.startMs)
  
  doc.ele('asset-clip', {
    name: 'Image',
    start: startTime,
    duration: duration,
    src: clip.src
  })
}

function addAudioClip(doc: any, clip: AudioClip) {
  const startTime = formatTimecode(clip.startMs)
  const duration = formatTimecode(clip.endMs - clip.startMs)
  
  doc.ele('asset-clip', {
    name: 'Audio',
    start: startTime,
    duration: duration,
    src: clip.src,
    audioRole: 'dialogue'
  })
}

function formatTimecode(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  
  const remainingMinutes = minutes % 60
  const remainingSeconds = seconds % 60
  
  return `${hours.toString().padStart(2, '0')}:${remainingMinutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}s`
}
