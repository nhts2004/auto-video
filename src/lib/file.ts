// File operations utilities

export interface FileDialogOptions {
  title: string
  filters: Array<{
    name: string
    extensions: string[]
  }>
  properties?: string[]
}

export interface SaveDialogOptions {
  title: string
  filters: Array<{
    name: string
    extensions: string[]
  }>
  defaultPath?: string
}

export async function openFileDialog(options: FileDialogOptions): Promise<string[]> {
  // This would be implemented in the main process
  // For now, return empty array
  return []
}

export async function saveFileDialog(options: SaveDialogOptions): Promise<string | null> {
  // This would be implemented in the main process
  // For now, return null
  return null
}

export function getFileExtension(filePath: string): string {
  return filePath.split('.').pop()?.toLowerCase() || ''
}

export function isImageFile(filePath: string): boolean {
  const ext = getFileExtension(filePath)
  return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tiff'].includes(ext)
}

export function isAudioFile(filePath: string): boolean {
  const ext = getFileExtension(filePath)
  return ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'].includes(ext)
}

export function isSubtitleFile(filePath: string): boolean {
  const ext = getFileExtension(filePath)
  return ['srt', 'vtt', 'ass', 'ssa'].includes(ext)
}

export function getFileName(filePath: string): string {
  return filePath.split('/').pop() || filePath.split('\\').pop() || ''
}

export function getFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }
  
  return `${size.toFixed(1)} ${units[unitIndex]}`
}
