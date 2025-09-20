import { useEffect, useRef } from 'react'
import Moveable from 'react-moveable'

interface MoveableOverlayProps {
  clip: any // TextClip | ImageClip
}

export default function MoveableOverlay({ clip }: MoveableOverlayProps) {
  const targetRef = useRef<HTMLDivElement>(null)

  const handleDrag = (e: any) => {
    // TODO: Update clip transform matrix
    console.log('Drag:', e.transform)
  }

  const handleResize = (e: any) => {
    // TODO: Update clip transform matrix
    console.log('Resize:', e.transform)
  }

  const handleRotate = (e: any) => {
    // TODO: Update clip transform matrix
    console.log('Rotate:', e.transform)
  }

  const handleScale = (e: any) => {
    // TODO: Update clip transform matrix
    console.log('Scale:', e.transform)
  }

  const handleSkew = (e: any) => {
    // TODO: Update clip transform matrix
    console.log('Skew:', e.transform)
  }

  return (
    <>
      {/* Invisible target for moveable */}
      <div
        ref={targetRef}
        className="absolute pointer-events-none"
        style={{
          transform: `matrix(${clip.transform.matrix.join(',')})`,
          width: clip.type === 'image' ? 200 : 'auto',
          height: clip.type === 'image' ? 200 : 'auto',
        }}
      />
      
      <Moveable
        target={targetRef.current}
        draggable={true}
        resizable={true}
        rotatable={true}
        scalable={true}
        skewable={true}
        onDrag={handleDrag}
        onResize={handleResize}
        onRotate={handleRotate}
        onScale={handleScale}
        onSkew={handleSkew}
        renderDirections={['nw', 'n', 'ne', 'w', 'e', 'sw', 's', 'se']}
        edge={false}
        zoom={1}
        origin={false}
        padding={{ left: 0, top: 0, right: 0, bottom: 0 }}
      />
    </>
  )
}
