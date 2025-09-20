// JSON export for project files

import { Project } from '../projectSchema'
import { writeFile } from 'fs/promises'

export interface JSONExportConfig {
  project: Project
  outPath: string
}

export async function exportJSON(config: JSONExportConfig): Promise<string> {
  const { project, outPath } = config
  
  // Serialize project to JSON
  const jsonData = JSON.stringify(project, null, 2)
  
  // Write to file (in real implementation, this would be handled by main process)
  console.log('JSON export:', outPath)
  console.log('Project data:', jsonData)
  
  return outPath
}

export function validateProject(project: any): boolean {
  // Basic validation - in real implementation, use Zod schema
  return (
    project &&
    typeof project.id === 'string' &&
    typeof project.name === 'string' &&
    Array.isArray(project.tracks) &&
    typeof project.fps === 'number' &&
    project.output &&
    typeof project.output.width === 'number' &&
    typeof project.output.height === 'number'
  )
}

export function createProjectBackup(project: Project): Project {
  return {
    ...project,
    id: crypto.randomUUID(),
    name: `${project.name} (Backup)`,
    // Add timestamp to backup name
    // In real implementation, you might want to add metadata
  }
}
