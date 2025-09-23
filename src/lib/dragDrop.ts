import type { DragEvent as ReactDragEvent } from 'react'

export const ASSET_DRAG_MIME = 'application/x-subtitle-composer-asset'

export type AssetDragKind = 'image' | 'audio' | 'subtitle'

export interface AssetDragData {
  assetId: string
  assetKind: AssetDragKind
}

export const setAssetDragData = (event: ReactDragEvent, data: AssetDragData) => {
  event.dataTransfer.setData(ASSET_DRAG_MIME, JSON.stringify(data))
  event.dataTransfer.effectAllowed = 'copy'
}

export const readAssetDragData = (event: ReactDragEvent | DragEvent): AssetDragData | null => {
  const payload = event.dataTransfer?.getData(ASSET_DRAG_MIME)
  if (!payload) return null

  try {
    return JSON.parse(payload) as AssetDragData
  } catch (error) {
    console.warn('Failed to parse asset drag payload', error)
    return null
  }
}
