import { z } from "zod";

// Transform matrix: [a, b, c, d, tx, ty] representing:
// [a c tx]   [x]   [a*x + c*y + tx]
// [b d ty] * [y] = [b*x + d*y + ty]
// [0 0 1 ]   [1]   [1              ]
export const TransformZ = z.object({
  matrix: z.tuple([z.number(), z.number(), z.number(), z.number(), z.number(), z.number()])
    .default([1, 0, 0, 1, 0, 0]) // Identity matrix
});

export const TextStyleZ = z.object({
  fontFamily: z.string().default("Inter"),
  fontWeight: z.union([z.number(), z.string()]).default(400),
  fontSize: z.number().default(48),
  lineHeight: z.number().default(1.2),
  letterSpacing: z.number().default(0),
  color: z.string().default("#111111"),
  stroke: z.object({ 
    width: z.number().default(0), 
    color: z.string().default("#000000") 
  }).default({ width: 0, color: "#000000" }),
  shadow: z.object({ 
    x: z.number().default(0), 
    y: z.number().default(0), 
    blur: z.number().default(0), 
    color: z.string().default("#00000088") 
  }).default({ x: 0, y: 0, blur: 0, color: "#00000088" })
});

export const ClipBaseZ = z.object({
  id: z.string(),
  startMs: z.number().nonnegative(),
  endMs: z.number().positive()
});

export const ImageClipZ = ClipBaseZ.extend({
  type: z.literal("image"),
  src: z.string(),
  assetId: z.string().optional(),
  fit: z.enum(["cover", "contain", "fill"]).default("cover"),
  width: z.number().default(640),
  height: z.number().default(360),
  transform: TransformZ
});

export const TextClipZ = ClipBaseZ.extend({
  type: z.literal("text"),
  text: z.string(),
  sourceAssetId: z.string().optional(),
  writingMode: z.enum(["horizontal-tb", "vertical-rl"]).default("horizontal-tb"),
  transform: TransformZ,
  style: TextStyleZ
});

export const AudioClipZ = ClipBaseZ.extend({
  type: z.literal("audio"),
  src: z.string(),
  assetId: z.string().optional(),
  gainDb: z.number().default(0)
});

export const TrackZ = z.object({
  id: z.string(),
  kind: z.enum(["video", "text", "audio"]),
  clips: z.array(z.union([ImageClipZ, TextClipZ, AudioClipZ]))
});

export const ProjectZ = z.object({
  id: z.string(),
  name: z.string(),
  baseWidth: z.number().default(1000),   // Logical coordinate system
  baseHeight: z.number().default(1000),
  fps: z.number().default(30),
  output: z.object({
    width: z.number().default(1920),
    height: z.number().default(1080)
  }),
  tracks: z.array(TrackZ),
  assets: z.object({
    fonts: z.array(z.object({ 
      name: z.string(), 
      file: z.string() 
    })).default([])
  })
});

// TypeScript types derived from Zod schemas
export type Project = z.infer<typeof ProjectZ>;
export type TextClip = z.infer<typeof TextClipZ>;
export type ImageClip = z.infer<typeof ImageClipZ>;
export type AudioClip = z.infer<typeof AudioClipZ>;
export type Track = z.infer<typeof TrackZ>;
export type Transform = z.infer<typeof TransformZ>;
export type TextStyle = z.infer<typeof TextStyleZ>;

// Utility functions for working with transforms
export const createIdentityTransform = (): Transform => ({
  matrix: [1, 0, 0, 1, 0, 0]
});

export const createTransform = (
  x: number = 0, 
  y: number = 0, 
  scaleX: number = 1, 
  scaleY: number = 1, 
  rotation: number = 0
): Transform => {
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  
  return {
    matrix: [
      scaleX * cos, scaleX * sin,
      -scaleY * sin, scaleY * cos,
      x, y
    ]
  };
};

// Default project factory
export const createDefaultProject = (): Project => ({
  id: crypto.randomUUID(),
  name: "Untitled Project",
  baseWidth: 1000,
  baseHeight: 1000,
  fps: 30,
  output: {
    width: 1920,
    height: 1080
  },
  tracks: [
    {
      id: crypto.randomUUID(),
      kind: "text",
      clips: []
    },
    {
      id: crypto.randomUUID(),
      kind: "video",
      clips: []
    },
    {
      id: crypto.randomUUID(),
      kind: "audio",
      clips: []
    }
  ],
  assets: {
    fonts: []
  }
});
