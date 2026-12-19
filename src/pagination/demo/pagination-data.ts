// Shared fixtures so Lobe React and Effect native render identical content.
export const boundaryPresets = [0, 1, 50, 51, 120] as const

export const customPageSizes = [10, 25, 50, 100] as const

export const formatTotal = (total: number, range: readonly [number, number]) =>
  `${range[0]}-${range[1]} / 共 ${total} 条`
