Vai trò của bạn: Senior full-stack dev. Hãy tạo một ứng dụng desktop đa nền tảng (Win/macOS/Linux) để ghép hình–chữ–nhạc, import nhiều SRT, kéo-thả/xoay/bóp chữ (ngang/dọc), timeline + waveform, preview realtime, responsive 16:9 ↔ 9:16, export MP4 và export project (JSON + FCPXML).
0) Kết quả mong muốn
Một repo chạy được bằng pnpm i && pnpm dev (dev) và pnpm build (pack).
MVP hoàn chỉnh gồm: mở/lưu project JSON, import SRT, kéo-thả/xoay/bóp text, preview + timeline + waveform, đổi preset 16:9/9:16 auto-scale, export MP4 (H.264) + export FCPXML tối thiểu.
1) Kiến trúc & công nghệ
Shell desktop: Electron (main/renderer, IPC).
UI: React + TypeScript + Vite + Tailwind.
State: Zustand (+ Immer).
Timeline: wavesurfer.js (waveform, seek), timeline tự code đơn giản (virtualized) hoặc lib nhẹ.
Drag/Transform: react-moveable (drag/resize/rotate/skew); transform trả về matrix.
Text layout: DOM/CSS (hỗ trợ writing-mode: horizontal-tb | vertical-rl, text-orientation, kerning TViệt/Trung tốt).
SRT parser: subsrt (hoặc srt-parser-2).
Export video: @remotion/renderer + ffmpeg-static (Chromium headless → frames → FFmpeg H.264).
Schema validate: zod.
FCPXML: build XML bằng xmlbuilder2.
Packaging: electron-builder.
Font: cho phép import .ttf/.otf cục bộ; embed khi render (Chromium load local).
2) Cấu trúc thư mục
subtitle-composer/
  package.json
  electron/
    main.ts
    preload.ts
    ipc.ts          // đăng ký channels
  src/
    main.tsx
    App.tsx
    routes/
      Studio.tsx    // màn chính: Canvas + Timeline + Inspector
      Settings.tsx
    components/
      CanvasStage/
        CanvasStage.tsx     // render DOM layers
        MoveableOverlay.tsx // khung kéo/resize/rotate/skew
        Guides.tsx          // guides, snap
      Timeline/
        Timeline.tsx
        Ruler.tsx
        ClipsTrack.tsx
        Waveform.tsx
      Panels/
        LeftAssets.tsx      // ảnh/âm thanh/SRT
        RightInspector.tsx  // style/transform
        TopToolbar.tsx
      Modals/
        ImportSRT.tsx
    state/
      useProjectStore.ts
      usePlaybackStore.ts
    core/
      projectSchema.ts      // zod schemas + TS types
      engine/
        time.ts             // fps, ms↔frame
        selection.ts
        responsive.ts       // logic auto-scale
      exporters/
        exportVideo.ts      // Remotion + FFmpeg
        exportFCPXML.ts
        exportJSON.ts
      importers/
        importSRT.ts
      srt/
        normalize.ts        // hợp dòng, strip tags
    lib/
      file.ts               // open/save dialogs (IPC)
      fonts.ts              // load font files
    assets/
      demo/
        music.mp3
        bg.jpg
        sample.srt
    styles/
      index.css
  vite.config.ts
  tailwind.config.js
  tsconfig.json
  README.md
3) Data model (TypeScript + Zod)
Lưu layout trong toạ độ logic (vd 1000×1000) + transform matrix để dễ responsive. Khi đổi preset: nhân matrix với scale/translate phù hợp.
// src/core/projectSchema.ts
import { z } from "zod";
export const TransformZ = z.object({
  matrix: z.tuple([z.number(), z.number(), z.number(), z.number(), z.number(), z.number()]) // [a,b,c,d,tx,ty]
});
export const TextStyleZ = z.object({
  fontFamily: z.string().default("Inter"),
  fontWeight: z.union([z.number(), z.string()]).default(400),
  fontSize: z.number().default(48),
  lineHeight: z.number().default(1.2),
  letterSpacing: z.number().default(0),
  color: z.string().default("#111111"),
  stroke: z.object({ width: z.number().default(0), color: z.string().default("#000000") }).default({width:0,color:"#000"}),
  shadow: z.object({ x: z.number().default(0), y: z.number().default(0), blur: z.number().default(0), color: z.string().default("#00000088") }).default({x:0,y:0,blur:0,color:"#0000"})
});
export const ClipBaseZ = z.object({
  id: z.string(),
  startMs: z.number().nonnegative(),
  endMs: z.number().positive()
});
export const ImageClipZ = ClipBaseZ.extend({
  type: z.literal("image"),
  src: z.string(),
  fit: z.enum(["cover","contain","fill"]).default("cover"),
  transform: TransformZ
});
export const TextClipZ = ClipBaseZ.extend({
  type: z.literal("text"),
  text: z.string(),
  writingMode: z.enum(["horizontal-tb", "vertical-rl"]).default("horizontal-tb"),
  transform: TransformZ,
  style: TextStyleZ
});
export const AudioClipZ = ClipBaseZ.extend({
  type: z.literal("audio"),
  src: z.string(),
  gainDb: z.number().default(0)
});
export const TrackZ = z.object({
  id: z.string(),
  kind: z.enum(["video","text","audio"]),
  clips: z.array(z.union([ImageClipZ, TextClipZ, AudioClipZ]))
});
export const ProjectZ = z.object({
  id: z.string(),
  name: z.string(),
  baseWidth: z.number().default(1000),   // hệ toạ độ logic
  baseHeight: z.number().default(1000),
  fps: z.number().default(30),
  output: z.object({
    width: z.number().default(1920),
    height: z.number().default(1080)
  }),
  tracks: z.array(TrackZ),
  assets: z.object({
    fonts: z.array(z.object({ name: z.string(), file: z.string() })).default([])
  })
});
export type Project = z.infer<typeof ProjectZ>;
export type TextClip = z.infer<typeof TextClipZ>;
4) IPC channels (type-safe)
file:openProject → returns Project
file:saveProject (payload: Project) → void
file:importAssets (images/audio) → paths[]
srt:parse (paths[]) → TextClip[] // giữ start/end; đã normalize text
audio:waveform (path) → Float32Array | peaks[] // để vẽ waveform nhanh
render:start (payload: { project, outPath, codec: "h264", crf?: number })
emits: render:progress (0..1), render:done (path) / render:error
export:fpcxml (payload: { project, outPath }) → path
Sử dụng contextBridge + preload để expose API an toàn vào renderer.
5) Canvas & Preview
CanvasStage.tsx: render mỗi clip text/image đang “active” tại currentTimeMs.
Dùng DOM div/span + CSS: transform: matrix(a,b,c,d,tx,ty), writing-mode, text-orientation: upright (nếu cần).
Chế độ chọn: click → highlight khung; MoveableOverlay gắn lên element được chọn.
Playback: Audio phát bằng <audio> hoặc wavesurfer instance; requestAnimationFrame đọc currentTime và update UI.
Selection & Snap: snap lưới 8px; giữ Shift để lock trục; giữ Alt để scale từ center.
6) Timeline & Waveform
Ruler theo ms/frame (phụ thuộc fps).
Mỗi track: list clip (virtualized).
Waveform dùng wavesurfer.js (peaks pre-compute off-thread nếu cần).
Kéo mép clip để trim; kéo toàn clip để move; drag-select multi clips.
Seek theo click trên ruler/waveform.
7) Responsive 16:9 ↔ 9:16
Preset:
16:9 → output (1920,1080)
9:16 → output (1080,1920)
Thuật toán scale matrix (pseudo):
function remapTransform(oldW, oldH, newW, newH, t: [a,b,c,d,tx,ty]) {
  const sx = newW / oldW;
  const sy = newH / oldH; // scale không đồng nhất để giữ đúng “bóp chữ”
  // áp dụng scale + translate:
  const [a,b,c,d,tx,ty] = t;
  return [a*sx, b*sy, c*sx, d*sy, tx*sx, ty*sy] as const;
}
Cho phép auto (áp dụng cho tất cả layers) + manual tweak sau đó.
8) Import SRT → Text Clips
importSRT(paths[])
Parse từng SRT → list { startMs, endMs, text }.
normalize: gộp dòng, bỏ <i>, {\\an8}…; trim khoảng trắng.
Map mỗi mục → TextClip:
writingMode = "horizontal-tb"
style.fontSize = 48 (base 1000×1000)
transform.matrix = [1,0,0,1, 100, 800] (ở cạnh dưới giữa — hoặc auto-layout)
Thêm các clip vào track T1 (text).
9) Export MP4 (Remotion + FFmpeg)
Tạo component React Composition đọc Project + currentFrame.
Render headless Chromium → pipe frames → ffmpeg-static:
H.264, -pix_fmt yuv420p, -profile:v high, -crf 18..23.
Mux audio gốc (nhạc nền) -shortest.
Emit progress (frameIndex / totalFrames).
10) Export FCPXML (tối thiểu)
Map:
Image → asset-clip (duration)
Audio → asset-clip audio
Text → title với text-style (font, size, color, alignment); position/transform càng gần với matrix; nếu vertical không được hỗ trợ, set note và option “bake as PNG sequence” (chưa cần cho MVP).
Time: PT…S theo giây (ms/1000).
Một sequence duy nhất, rate = fps.
11) UI/UX chính
TopToolbar: New/Open/Save, Import SRT, Preset (16:9/9:16), Export MP4/FCPXML, Zoom timeline, Snap toggle.
LeftAssets: Danh sách ảnh/nhạc/SRT đã import (kéo vào canvas hoặc timeline).
CanvasStage (center) + MoveableOverlay.
RightInspector: Tab Text (font, size, color, stroke, shadow, alignment, writing-mode), Tab Transform (X/Y, W/H, rotate, skew, scale X/Y, matrix raw).
Bottom Timeline: ruler, waveform, tracks.
12) Phím tắt
Space = Play/Pause
Ctrl/Cmd+S = Save
Del = Delete clip
Ctrl/Cmd+D = Duplicate
Shift+Drag = constrain
Alt+Drag = scale from center
Ctrl/Cmd+G = Group (future)
13) Scripts & phụ thuộc
package.json (chính)
Scripts:
dev: Vite + Electron (concurrently)
build: build renderer + electron-builder
lint, typecheck
Deps chính:
react, react-dom, zustand, immer, tailwindcss, subsrt, wavesurfer.js, react-moveable, @remotion/renderer, ffmpeg-static, xmlbuilder2, zod
DevDeps: electron, electron-builder, vite, typescript, @types/*
14) Acceptance Criteria (MVP)
Project lifecycle
Tạo/mở/lưu JSON; auto-save mỗi 30s.
Import
Import ảnh (jpg/png), nhạc (mp3/wav), SRT (≥1 file).
SRT → text clips giữ đúng thời gian.
Canvas
Chọn clip text → khung bao; kéo/resize/rotate/skew; đổi writing-mode ngang/dọc; scaleX/scaleY để “bóp chữ”.
Timeline + Waveform
Hiển thị waveform; seek chính xác; kéo trim clip; kéo vị trí clip.
Preview
Play/Pause mượt ở 30fps; text xuất hiện/biến mất đúng mốc.
Responsive
Chuyển preset 16:9 ↔ 9:16 → toàn bộ layout auto-scale hợp lý; user vẫn chỉnh tay được.
Export
Xuất MP4 H.264 1080p30, tiếng nhạc đúng độ dài.
Xuất FCPXML mở được trong DaVinci/FinalCut (ít nhất hiển thị đúng timing các title).
15) Các file/tối thiểu phải tạo
electron/main.ts, electron/preload.ts, electron/ipc.ts
src/state/useProjectStore.ts (CRUD clips, tracks, selection)
src/components/CanvasStage/*, src/components/Timeline/*, src/components/Panels/*
src/core/importers/importSRT.ts, src/core/exporters/exportVideo.ts, src/core/exporters/exportFCPXML.ts, src/core/exporters/exportJSON.ts
src/core/engine/responsive.ts, src/core/engine/time.ts
assets/demo/* + README.md hướng dẫn chạy
16) Gợi ý triển khai theo bước (để LLM code tuần tự)
Scaffold Electron + React + Vite + TS + Tailwind; preload expose API stub.
Khai báo ProjectZ (zod) + useProjectStore (Zustand).
Import SRT → tạo TextClip[]; render text đơn giản trên CanvasStage theo thời gian cố định.
Tích hợp wavesurfer + timeline tối giản + play/pause/seek.
Tích hợp react-moveable (drag/resize/rotate/skew + update matrix).
Viết responsive.remapTransform() và preset switch 16:9/9:16.
Export MP4 (Remotion + FFmpeg) + progress IPC.
Export FCPXML tối thiểu (image/audio/text với timing).
Hoàn thiện Inspector (font, size, color, stroke, shadow, writing-mode).
17) Lưu ý kỹ thuật
Cần font fallback tốt cho tiếng Việt/Trung; cho phép add font tuỳ biến (nạp file .ttf).
Khi render Remotion: load font qua @font-face trỏ tới path local (copy vào temp).
Tránh drift A/V: render theo frameIndex, mux audio riêng với -shortest.
SRT “dòng trống/HTML tag”: phải normalize; hợp dòng “—” nếu cần.
Vertical text trong FCPXML có thể không chuẩn ở mọi NLE → ghi chú trong README.
Nhiệm vụ: Tạo repository theo đặc tả trên, ưu tiên phần chạy được: import SRT → kéo-thả/xoay/bóp text → preview → export MP4 + FCPXML. Viết mã TypeScript sạch, component tách nhỏ, state rõ ràng, IPC type-safe. Kèm demo assets, README chi tiết.