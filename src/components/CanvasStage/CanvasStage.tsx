import { useProjectStore } from '../../state/useProjectStore'
import { usePlaybackStore } from '../../state/usePlaybackStore'
import MoveableOverlay from './MoveableOverlay'

export default function CanvasStage() {
  const { project, selectedClipIds, getClipsAtTime } = useProjectStore()
  const { currentTimeMs } = usePlaybackStore()

  if (!project) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center text-gray-500">
          <div className="text-4xl mb-2">🎬</div>
          <p>No project loaded</p>
        </div>
      </div>
    )
  }

  const activeClips = getClipsAtTime(currentTimeMs)
  const selectedClip = selectedClipIds.length === 1 ? 
    activeClips.find(clip => clip.id === selectedClipIds[0]) : null

  // Calculate scale factor for responsive design
  const scaleX = project.output.width / project.baseWidth
  const scaleY = project.output.height / project.baseHeight

  return (
    <div className="h-full relative bg-gray-100 overflow-hidden">
      {/* Canvas Container */}
      <div 
        className="relative mx-auto bg-white shadow-lg"
        style={{
          width: project.baseWidth,
          height: project.baseHeight,
          transform: `scale(${Math.min(scaleX, scaleY)})`,
          transformOrigin: 'center center'
        }}
      >
        {/* Active Clips */}
        {activeClips.map((clip) => {
          if (clip.type === 'text') {
            return (
              <div
                key={clip.id}
                className={`absolute cursor-pointer ${
                  selectedClipIds.includes(clip.id) ? 'ring-2 ring-primary-500' : ''
                }`}
                style={{
                  transform: `matrix(${clip.transform.matrix.join(',')})`,
                  writingMode: clip.writingMode,
                  fontFamily: clip.style.fontFamily,
                  fontSize: clip.style.fontSize,
                  fontWeight: clip.style.fontWeight,
                  color: clip.style.color,
                  lineHeight: clip.style.lineHeight,
                  letterSpacing: clip.style.letterSpacing,
                  textShadow: clip.style.shadow.blur > 0 
                    ? `${clip.style.shadow.x}px ${clip.style.shadow.y}px ${clip.style.shadow.blur}px ${clip.style.shadow.color}`
                    : 'none',
                  WebkitTextStroke: clip.style.stroke.width > 0 
                    ? `${clip.style.stroke.width}px ${clip.style.stroke.color}`
                    : 'none'
                }}
                onClick={() => {
                  // TODO: Select clip
                  console.log('Select clip:', clip.id)
                }}
              >
                {clip.text}
              </div>
            )
          }

          if (clip.type === 'image') {
            return (
              <div
                key={clip.id}
                className={`absolute cursor-pointer ${
                  selectedClipIds.includes(clip.id) ? 'ring-2 ring-primary-500' : ''
                }`}
                style={{
                  transform: `matrix(${clip.transform.matrix.join(',')})`,
                  width: 200, // Default width
                  height: 200, // Default height
                }}
                onClick={() => {
                  // TODO: Select clip
                  console.log('Select clip:', clip.id)
                }}
              >
                <img
                  src={clip.src}
                  alt=""
                  className="w-full h-full object-cover"
                  style={{
                    objectFit: clip.fit
                  }}
                />
              </div>
            )
          }

          return null
        })}

        {/* Moveable Overlay for selected clip */}
        {selectedClip && (
          <MoveableOverlay clip={selectedClip} />
        )}
      </div>

      {/* Canvas Info */}
      <div className="absolute top-4 left-4 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
        {project.baseWidth} × {project.baseHeight} • {project.fps}fps
      </div>

      {/* Time Display */}
      <div className="absolute top-4 right-4 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
        {Math.floor(currentTimeMs / 1000)}s
      </div>

      {/* Empty State */}
      {activeClips.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-gray-500">
            <div className="text-4xl mb-2">🎬</div>
            <p>No clips at current time</p>
            <p className="text-sm">Import assets and add clips to the timeline</p>
          </div>
        </div>
      )}
    </div>
  )
}
