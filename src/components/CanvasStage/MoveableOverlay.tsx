import Moveable from 'react-moveable'
import type { ImageClip, TextClip } from '../../core/projectSchema'

interface MoveableOverlayProps {
  clip: TextClip | ImageClip
  target: HTMLElement | null
  onTransform: (matrix: number[]) => void
}

const extractMatrix = (target: HTMLElement) => {
  const style = target.style.transform || getComputedStyle(target).transform
  if (!style || style === 'none') {
    return [1, 0, 0, 1, 0, 0]
  }

  const domMatrix = new DOMMatrix(style)
  return [domMatrix.a, domMatrix.b, domMatrix.c, domMatrix.d, domMatrix.e, domMatrix.f]
}

export default function MoveableOverlay({ clip, target, onTransform }: MoveableOverlayProps) {
  return (
    <Moveable
      key={clip.id}
      target={target ?? undefined}
      draggable
      resizable
      rotatable
      scalable
      keepRatio={clip.type === 'image'}
      throttleDrag={0}
      throttleScale={0}
      throttleRotate={0}
      origin={false}
      snappable
      snapContainer={target?.parentElement ?? undefined}
      snapCenter={false}
      snapElement={true}
      snapVertical={true}
      snapHorizontal={true}
      snapGap={true}
      elementGuidelines={target?.parentElement
        ? Array.from(target.parentElement.children).filter((el) => el !== target)
        : []}
      onRender={({ target: renderTarget }) => {
        if (!renderTarget) return
        onTransform(extractMatrix(renderTarget as HTMLElement))
      }}
      hideDefaultLines={false}
      lineStyle={{ borderColor: '#3b82f6' }}
      controlPadding={6}
      controlStyle={{
        backgroundColor: '#0ea5e9',
        border: '1px solid #fff',
        width: 10,
        height: 10,
      }}
    />
  )
}
