import { Transform } from '../projectSchema'

// Responsive design utilities for handling different aspect ratios

export interface AspectRatio {
  width: number
  height: number
  name: string
}

export const ASPECT_RATIOS: AspectRatio[] = [
  { width: 1920, height: 1080, name: '16:9 HD' },
  { width: 3840, height: 2160, name: '16:9 4K' },
  { width: 1080, height: 1920, name: '9:16 Mobile' },
  { width: 1080, height: 1080, name: '1:1 Square' },
]

export function remapTransform(
  oldWidth: number,
  oldHeight: number,
  newWidth: number,
  newHeight: number,
  transform: Transform
): Transform {
  const scaleX = newWidth / oldWidth
  const scaleY = newHeight / oldHeight
  
  const [a, b, c, d, tx, ty] = transform.matrix
  
  return {
    matrix: [
      a * scaleX, b * scaleY,
      c * scaleX, d * scaleY,
      tx * scaleX, ty * scaleY
    ]
  }
}

export function calculateScaleFactor(
  baseWidth: number,
  baseHeight: number,
  outputWidth: number,
  outputHeight: number
): { scaleX: number; scaleY: number; uniform: number } {
  const scaleX = outputWidth / baseWidth
  const scaleY = outputHeight / baseHeight
  const uniform = Math.min(scaleX, scaleY)
  
  return { scaleX, scaleY, uniform }
}

export function getAspectRatio(width: number, height: number): string {
  const ratio = width / height
  
  if (Math.abs(ratio - 16/9) < 0.01) return '16:9'
  if (Math.abs(ratio - 9/16) < 0.01) return '9:16'
  if (Math.abs(ratio - 1) < 0.01) return '1:1'
  if (Math.abs(ratio - 4/3) < 0.01) return '4:3'
  if (Math.abs(ratio - 3/4) < 0.01) return '3:4'
  
  return `${width}:${height}`
}

export function fitToAspectRatio(
  contentWidth: number,
  contentHeight: number,
  targetWidth: number,
  targetHeight: number,
  fit: 'cover' | 'contain' | 'fill' = 'contain'
): { x: number; y: number; width: number; height: number } {
  const contentRatio = contentWidth / contentHeight
  const targetRatio = targetWidth / targetHeight
  
  let scale: number
  let x: number
  let y: number
  let width: number
  let height: number
  
  switch (fit) {
    case 'cover':
      scale = Math.max(targetWidth / contentWidth, targetHeight / contentHeight)
      width = contentWidth * scale
      height = contentHeight * scale
      x = (targetWidth - width) / 2
      y = (targetHeight - height) / 2
      break
      
    case 'contain':
      scale = Math.min(targetWidth / contentWidth, targetHeight / contentHeight)
      width = contentWidth * scale
      height = contentHeight * scale
      x = (targetWidth - width) / 2
      y = (targetHeight - height) / 2
      break
      
    case 'fill':
      width = targetWidth
      height = targetHeight
      x = 0
      y = 0
      break
      
    default:
      throw new Error(`Unknown fit mode: ${fit}`)
  }
  
  return { x, y, width, height }
}

export function createResponsiveTransform(
  baseWidth: number,
  baseHeight: number,
  outputWidth: number,
  outputHeight: number,
  elementX: number,
  elementY: number,
  elementWidth: number,
  elementHeight: number
): Transform {
  const scaleX = outputWidth / baseWidth
  const scaleY = outputHeight / baseHeight
  
  return {
    matrix: [
      scaleX, 0,
      0, scaleY,
      elementX * scaleX, elementY * scaleY
    ]
  }
}
