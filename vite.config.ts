import { defineConfig, type BuildOptions, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import electronImport, { type ElectronOptions } from 'vite-plugin-electron'
import { fileURLToPath, URL } from 'node:url'

const resolveElectronPlugin = (mod: typeof electronImport): ((options: ElectronOptions | ElectronOptions[]) => Plugin[]) => {
  const maybeModule = mod as unknown as { default?: (options: ElectronOptions | ElectronOptions[]) => Plugin[] }
  return maybeModule.default ?? (mod as unknown as (options: ElectronOptions | ElectronOptions[]) => Plugin[])
}

const electron = resolveElectronPlugin(electronImport)

const createElectronBuild = (entry: string, fileName: string, emptyOutDir: boolean): BuildOptions => ({
  outDir: 'dist-electron',
  emptyOutDir,
  lib: {
    entry,
    formats: ['cjs'],
    fileName: () => fileName,
  },
  rollupOptions: {
    external: ['electron'],
  },
})

const MAIN_ENTRY = 'electron/main.ts'
const PRELOAD_ENTRY = 'electron/preload.ts'

const lifecycleEvent = process.env.npm_lifecycle_event ?? ''
const rendererOnly = lifecycleEvent === 'dev' || lifecycleEvent === 'dev:web'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    ...(rendererOnly
      ? []
      : electron([
          {
            // Main-Process entry file of the Electron App.
            entry: MAIN_ENTRY,
            vite: {
              build: createElectronBuild(MAIN_ENTRY, 'main.cjs', true),
            },
          },
          {
            entry: PRELOAD_ENTRY,
            vite: {
              build: createElectronBuild(PRELOAD_ENTRY, 'preload.cjs', false),
            },
            onstart(options) {
              // Notify the Renderer-Process to reload the page when the Preload-Scripts build is complete,
              // instead of restarting the entire Electron App.
              options.reload()
            },
          },
        ])),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
  },
})
