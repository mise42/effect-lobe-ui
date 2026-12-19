// Shared inputs of ./identity-samples.ts (Effect) and ./identity-reference.tsx (Lobe 6.31).

/** A local image, so both sides load the same image without the network. */
export const photo =
  'data:image/svg+xml;base64,' +
  btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#7c9cff"/><stop offset="1" stop-color="#3956eb"/></linearGradient></defs>
  <rect width="96" height="96" fill="url(#g)"/>
  <circle cx="75" cy="23" r="5" fill="#f6f7f9"/>
  <path d="M44 12 Q48 40 76 44 Q48 48 44 76 Q40 48 12 44 Q40 40 44 12Z" fill="#f6f7f9"/></svg>`)

/** A same-origin URL that never resolves to an image, for the failed-load fallback. */
export const brokenPhoto = '/__identity-missing-avatar.png'

export const tiles = [
  '蓝星云',
  'Arctic Sky',
  '流星',
  'Cosmic Jet',
  '月光',
  'Lunar Lake',
  '彗星',
  'Milky Way',
  '极光',
  'Amber Glow',
  '行星',
  'Twin Hills',
]

export const badgeStatuses = [
  ['success', '已完成'],
  ['processing', '处理中'],
  ['warning', '已暂停'],
  ['error', '已失败'],
  ['default', '未开始'],
] as const
