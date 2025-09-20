import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import type { OpenDialogOptions, SaveDialogOptions } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const APP_ROOT = join(__dirname, '..')

// Built output structure:
// dist/index.html
// dist-electron/main.cjs
// dist-electron/preload.cjs
process.env.APP_ROOT = APP_ROOT

export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'] ?? null
export const MAIN_DIST = join(APP_ROOT, 'dist-electron')
export const RENDERER_DIST = join(APP_ROOT, 'dist')

const VITE_PUBLIC = VITE_DEV_SERVER_URL ? join(APP_ROOT, 'public') : RENDERER_DIST
process.env.VITE_PUBLIC = VITE_PUBLIC

let win: BrowserWindow | null

function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    icon: join(VITE_PUBLIC, 'electron-vite.ico'),
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', new Date().toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(join(RENDERER_DIST, 'index.html'))
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(createWindow)

async function withDialogWindow<T>(
  runWithWindow: (browserWindow: BrowserWindow) => Promise<T>,
  runWithoutWindow: () => Promise<T>,
): Promise<T> {
  if (win) {
    return runWithWindow(win)
  }
  return runWithoutWindow()
}

// IPC handlers
ipcMain.handle('file:openProject', async () => {
  const options: OpenDialogOptions = {
    title: 'Open Project',
    filters: [
      { name: 'Project Files', extensions: ['json'] },
      { name: 'All Files', extensions: ['*'] },
    ],
    properties: ['openFile'],
  }

  const result = await withDialogWindow(
    (browserWindow) => dialog.showOpenDialog(browserWindow, options),
    () => dialog.showOpenDialog(options),
  )

  if (!result.canceled && result.filePaths.length > 0) {
    try {
      const data = await readFile(result.filePaths[0], 'utf-8')
      return JSON.parse(data)
    } catch (error) {
      throw new Error(`Failed to open project: ${error}`)
    }
  }

  return null
})

ipcMain.handle('file:saveProject', async (_event, project: unknown) => {
  const options: SaveDialogOptions = {
    title: 'Save Project',
    filters: [
      { name: 'Project Files', extensions: ['json'] },
      { name: 'All Files', extensions: ['*'] },
    ],
    defaultPath: 'project.json',
  }

  const result = await withDialogWindow(
    (browserWindow) => dialog.showSaveDialog(browserWindow, options),
    () => dialog.showSaveDialog(options),
  )

  if (!result.canceled && result.filePath) {
    try {
      await writeFile(result.filePath, JSON.stringify(project, null, 2))
      return result.filePath
    } catch (error) {
      throw new Error(`Failed to save project: ${error}`)
    }
  }

  return null
})

ipcMain.handle('file:importAssets', async () => {
  const options: OpenDialogOptions = {
    title: 'Import Assets',
    filters: [
      { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'] },
      {
        name: 'Audio',
        extensions: ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'aiff', 'alac', 'opus', 'wma', 'wavpack'],
      },
      { name: 'Subtitle', extensions: ['srt', 'vtt'] },
      { name: 'All Files', extensions: ['*'] },
    ],
    properties: ['openFile', 'multiSelections'],
  }

  const result = await withDialogWindow(
    (browserWindow) => dialog.showOpenDialog(browserWindow, options),
    () => dialog.showOpenDialog(options),
  )

  if (!result.canceled) {
    return result.filePaths
  }

  return []
})

ipcMain.handle('srt:parse', async () => {
  // This will be implemented when we add SRT parsing
  return []
})

ipcMain.handle('audio:waveform', async () => {
  // This will be implemented when we add waveform analysis
  return new Float32Array(0)
})

ipcMain.handle('render:start', async () => {
  // This will be implemented when we add video rendering
  return { success: false, error: 'Not implemented yet' }
})

ipcMain.handle('export:fcpxml', async () => {
  // This will be implemented when we add FCPXML export
  return null
})
