// Font management utilities

export interface FontInfo {
  name: string
  file: string
  family: string
  weight: number
  style: 'normal' | 'italic'
}

export async function loadFont(fontPath: string): Promise<FontInfo> {
  // This would be implemented to load font files
  // For now, return mock data
  return {
    name: 'Custom Font',
    file: fontPath,
    family: 'CustomFont',
    weight: 400,
    style: 'normal'
  }
}

export function registerFont(fontInfo: FontInfo): void {
  // Register font with CSS @font-face
  const style = document.createElement('style')
  style.textContent = `
    @font-face {
      font-family: '${fontInfo.family}';
      src: url('${fontInfo.file}');
      font-weight: ${fontInfo.weight};
      font-style: ${fontInfo.style};
    }
  `
  document.head.appendChild(style)
}

export function getAvailableFonts(): FontInfo[] {
  // Get list of available fonts
  // This would scan the system fonts and loaded custom fonts
  return [
    { name: 'Inter', file: '', family: 'Inter', weight: 400, style: 'normal' },
    { name: 'Arial', file: '', family: 'Arial', weight: 400, style: 'normal' },
    { name: 'Helvetica', file: '', family: 'Helvetica', weight: 400, style: 'normal' },
    { name: 'Times New Roman', file: '', family: 'Times New Roman', weight: 400, style: 'normal' },
  ]
}

export function validateFontFile(filePath: string): boolean {
  const ext = filePath.split('.').pop()?.toLowerCase()
  return ext === 'ttf' || ext === 'otf' || ext === 'woff' || ext === 'woff2'
}
