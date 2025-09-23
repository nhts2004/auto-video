# Subtitle Composer

A desktop application for composing text, images, and audio on a timeline with subtitle support. Built with Electron, React, TypeScript, and modern web technologies.

## Features

- 🎬 **Timeline-based editing** with drag-and-drop interface
- 📝 **Text editing** with support for horizontal and vertical text
- 🖼️ **Image and audio import** with visual timeline
- 🎵 **Waveform visualization** for audio tracks
- 📱 **Responsive design** with 16:9 ↔ 9:16 preset switching
- 🎥 **Video export** to MP4 (H.264) using Remotion + FFmpeg
- 📄 **FCPXML export** for Final Cut Pro / DaVinci Resolve compatibility
- 🔤 **SRT subtitle import** with automatic text clip generation

## Technology Stack

- **Desktop**: Electron
- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **State Management**: Zustand + Immer
- **Validation**: Zod
- **Timeline**: Custom implementation with wavesurfer.js
- **Transform**: react-moveable for drag/resize/rotate/skew
- **Export**: Remotion + FFmpeg for video, xmlbuilder2 for FCPXML
- **Subtitle**: subsrt for SRT parsing

## Getting Started

### Prerequisites

- Node.js 18+ 
- pnpm (recommended) or npm

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd subtitle-composer
```

2. Install dependencies:
```bash
pnpm install
```

3. Start the web development server:
```bash
pnpm dev
```

This starts the Vite dev server only and serves the app at `http://localhost:5173/`.
If you need to run the Electron shell, use:

```bash
pnpm run dev:electron
```

> **Note:** Running the Electron shell requires the system dependencies for Electron (e.g. libatk / FUSE on Linux). If they are
> missing the browser-only dev server continues to work without them.

### Building

To build the application for production:

```bash
pnpm build
```

This will create a distributable package in the `dist` folder.

## Project Structure

```
subtitle-composer/
├── electron/                 # Electron main process
│   ├── main.ts              # Main process entry
│   ├── preload.ts           # Preload script for secure IPC
│   └── ipc.ts               # IPC channel definitions
├── src/                     # React renderer process
│   ├── components/          # React components
│   │   ├── CanvasStage/    # Canvas and moveable overlay
│   │   ├── Timeline/       # Timeline components
│   │   └── Panels/         # UI panels
│   ├── state/              # Zustand stores
│   ├── core/               # Core logic and schemas
│   └── routes/             # Main application routes
├── assets/demo/            # Demo assets
└── dist/                   # Built application
```

## Usage

### Creating a New Project

1. Click "New" in the toolbar to create a new project
2. Configure project settings in the Settings tab
3. Set output resolution and frame rate

### Importing Assets

1. Click "Import Assets" to select images, audio, or SRT files
2. Assets will appear in the left panel
3. Drag assets to the timeline or canvas

### Adding Text Clips

1. Import SRT files to automatically generate text clips
2. Or manually add text clips through the interface
3. Use the Inspector panel to edit text properties

### Editing Clips

1. Select a clip on the canvas or timeline
2. Use the Inspector panel to modify properties:
   - Text: content, font, size, color, writing mode
   - Transform: position, scale, rotation, skew
   - Timing: start and end times

### Timeline Navigation

- Click on the ruler to seek to a specific time
- Use the play/pause button or spacebar
- Drag the timeline scrubber for precise control

### Export

1. **MP4 Export**: Click "Export MP4" to render video with H.264 encoding
2. **FCPXML Export**: Click "Export FCPXML" to create Final Cut Pro compatible project

## Keyboard Shortcuts

- `Space` - Play/Pause
- `Ctrl/Cmd + S` - Save project
- `Delete` - Delete selected clip
- `Ctrl/Cmd + D` - Duplicate selected clip
- `Shift + Drag` - Constrain movement to axis
- `Alt + Drag` - Scale from center

## Development

### Scripts

- `pnpm dev` - Start the Vite web development server
- `pnpm run dev:electron` - Start Vite and Electron together
- `pnpm build` - Build for production
- `pnpm lint` - Run ESLint
- `pnpm typecheck` - Run TypeScript type checking

### Architecture

The application follows a clean architecture pattern:

- **Electron Main Process**: Handles file operations, IPC, and system integration
- **React Renderer**: UI components and user interactions
- **Zustand Stores**: State management with Immer for immutable updates
- **Zod Schemas**: Type-safe data validation and serialization
- **Core Modules**: Pure functions for business logic

### IPC Channels

The application uses type-safe IPC channels:

- `file:openProject` - Open project file
- `file:saveProject` - Save project file
- `file:importAssets` - Import media assets
- `srt:parse` - Parse SRT subtitle files
- `audio:waveform` - Generate waveform data
- `render:start` - Start video rendering
- `export:fcpxml` - Export FCPXML

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Roadmap

- [ ] Advanced text styling (stroke, shadow, effects)
- [ ] Keyframe animation system
- [ ] Audio waveform visualization
- [ ] Multi-track audio mixing
- [ ] Plugin system for custom effects
- [ ] Cloud project sync
- [ ] Collaborative editing
- [ ] Advanced export options (ProRes, etc.)

## Support

For issues and questions, please create an issue on the GitHub repository.
