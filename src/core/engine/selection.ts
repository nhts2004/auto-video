// Selection management utilities

export interface SelectionState {
  selectedClipIds: string[]
  selectedTrackIds: string[]
  isMultiSelect: boolean
}

export function createSelectionState(): SelectionState {
  return {
    selectedClipIds: [],
    selectedTrackIds: [],
    isMultiSelect: false
  }
}

export function addToSelection(
  selection: SelectionState,
  clipId: string,
  isMultiSelect: boolean = false
): SelectionState {
  if (isMultiSelect) {
    return {
      ...selection,
      selectedClipIds: [...selection.selectedClipIds, clipId],
      isMultiSelect: true
    }
  } else {
    return {
      ...selection,
      selectedClipIds: [clipId],
      isMultiSelect: false
    }
  }
}

export function removeFromSelection(
  selection: SelectionState,
  clipId: string
): SelectionState {
  return {
    ...selection,
    selectedClipIds: selection.selectedClipIds.filter(id => id !== clipId)
  }
}

export function clearSelection(selection: SelectionState): SelectionState {
  return {
    ...selection,
    selectedClipIds: [],
    isMultiSelect: false
  }
}

export function toggleSelection(
  selection: SelectionState,
  clipId: string
): SelectionState {
  if (selection.selectedClipIds.includes(clipId)) {
    return removeFromSelection(selection, clipId)
  } else {
    return addToSelection(selection, clipId, true)
  }
}

export function isSelected(selection: SelectionState, clipId: string): boolean {
  return selection.selectedClipIds.includes(clipId)
}

export function getSelectionCount(selection: SelectionState): number {
  return selection.selectedClipIds.length
}
