<!--
This file provides concise, actionable guidance for AI coding agents working in this repository.
Generated: 2025-09-19
If you (human) have corrections — especially build/test commands, important file paths, or
non-standard conventions — please update this file so agents can be more precise.
-->

# Copilot instructions for the subtitle-composer / auto-video project

Quick context
- This repository contains an Electron + React + TypeScript desktop app (subtitle-composer) for composing text/image/audio on a timeline and exporting MP4 + FCPXML. If files are missing, use this doc to scaffold the MVP described in `video_app-instructions.md`.

Primary files & dirs to inspect (top-to-bottom)
1. `package.json`, `pnpm-lock.yaml`, `vite.config.ts`, `tsconfig.json`
2. `electron/` (IPC, `main.ts`, `preload.ts`)
3. `src/` (renderer: `main.tsx`, `App.tsx`, `components/`, `state/`, `core/`)
4. `assets/demo/` (sample media + SRT)

High-value tasks for an AI agent
- Scaffold Electron + Vite + React + TypeScript + Tailwind if missing; expose safe IPC via `preload.ts`.
- Implement `core/projectSchema.ts` (Zod) and `src/state/useProjectStore.ts` (Zustand + Immer). Follow the schema example in `video_app-instructions.md`.
- Add SRT import (`core/importers/importSRT.ts`) using `subsrt` or `srt-parser-2`, normalize text, and create `TextClip` items.
- Implement `CanvasStage` rendering DOM text layers with `transform: matrix(...)`, `writing-mode`, and integrate `react-moveable` for drag/resize/rotate/skew.
- Integrate `wavesurfer.js` for waveform and seek; expose `audio:waveform` IPC to precompute peaks.
- Implement export pipeline: `core/exporters/exportVideo.ts` (Remotion + `ffmpeg-static`) and `exportFCPXML.ts` (xmlbuilder2).

IPC & contracts (type-safe)
- `file:openProject` -> returns `Project`
- `file:saveProject` (payload: `Project`) -> void
- `file:importAssets` -> `string[]` (paths)
- `srt:parse` (paths[]) -> `TextClip[]`
- `audio:waveform` (path) -> peaks/Float32Array
- `render:start` (payload) -> emits `render:progress`, `render:done` / `render:error`

Conventions & patterns (project-specific)
- Project coordinates use logical base size (e.g., 1000×1000) + a 2D transform `matrix` for each layer — apply `remapTransform()` when changing output presets (16:9 ↔ 9:16).
- Text layout uses DOM/CSS (preferred) with `writing-mode` for vertical text; prefer font fallback and allow local font import (`.ttf`/`.otf`) loaded via `@font-face` for Remotion rendering.
- Keep renderer code in `src/` and Electron main/ipc code in `electron/`.

Quick examples (copy into code)
- Zod schema location: `src/core/projectSchema.ts` (use example schema in `video_app-instructions.md`).
- Remap transform function:
	- `src/core/engine/responsive.ts` export `remapTransform(oldW, oldH, newW, newH, matrix)

When you can't find specifics
- If the repo lacks manifests or README, scaffold minimal `package.json` and `README.md` describing `pnpm i && pnpm dev` and `pnpm build` scripts. Prefer `pnpm` as described in the original spec.

Acceptance & PR notes
- Add or update small unit tests for core pure functions (time conversions, remapTransform, SRT normalize). Use `vitest` or `jest` depending on repo.
- Keep PRs focused: one feature per PR, include changelog note and update `README.md` run steps.

Please review and provide any missing exact commands (dev/build), important non-standard paths, or CI details to make this guidance fully prescriptive.
