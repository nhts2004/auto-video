import Moveable, { OnRenderEnd, OnResizeEnd } from 'react-moveable'
import type { ImageClip, TextClip } from '../../core/projectSchema'

interface MoveableOverlayProps {
  clip: TextClip | ImageClip
  target: HTMLElement | null
  onTransform: (matrix: number[]) => void
  onResize?: (payload: { width: number; height: number; matrix: number[] }) => void
}

const extractMatrix = (target: HTMLElement) => {
  const style = target.style.transform || getComputedStyle(target).transform
  if (!style || style === 'none') {
    return [1, 0, 0, 1, 0, 0]
  }

  const domMatrix = new DOMMatrix(style)
  return [domMatrix.a, domMatrix.b, domMatrix.c, domMatrix.d, domMatrix.e, domMatrix.f]
}

export default function MoveableOverlay({ clip, target, onTransform, onResize }: MoveableOverlayProps) {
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
      onRenderEnd={(event: OnRenderEnd) => {
        const renderTarget = event.target
        if (!renderTarget) return
        onTransform(extractMatrix(renderTarget as HTMLElement))
      }}
      onResizeEnd={(event: OnResizeEnd) => {
        const resizeTarget = event.target
        if (!resizeTarget) return
        const matrix = extractMatrix(resizeTarget as HTMLElement)
        const computed = getComputedStyle(resizeTarget as HTMLElement)
        const width = parseFloat(computed.width) || (resizeTarget as HTMLElement).clientWidth
        const height = parseFloat(computed.height) || (resizeTarget as HTMLElement).clientHeight
        onTransform(matrix)
        onResize?.({ width, height, matrix })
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
