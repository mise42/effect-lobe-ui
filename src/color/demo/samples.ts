export const presets = [
  '#f4416c',
  '#ff8c42',
  '#ffce46',
  '#35b98a',
  '#298df4',
  '#8555eb',
  '#ed63b4',
  '#ffffff',
  '#222222',
]
export const colors = [
  { color: '', title: 'Default' },
  ...presets.slice(0, 6).map((color) => ({ color })),
  { color: 'transparent', title: 'Clear' },
]
export const swatches = {
  ColorSwatches: { colors },
  Custom: { colors, defaultValue: '#008899', enableColorPicker: true, shape: 'square' as const, size: 28 },
  Standalone: {
    colors: presets.map((color) => ({ color })),
    enableColorSwatches: false,
    enableColorPicker: true,
    defaultValue: '#8555eb',
  },
}
export const triggers = [
  { defaultValue: '#f4416c', recent: false },
  { defaultValue: '#298df4', showText: true, presets },
  { defaultValue: '#35b98a', trigger: 'chip', size: 'small', defaultFormat: 'rgb' },
] as const
export const initial = '#8555eb80'
export const row = 'display:flex;align-items:center;gap:12px;flex-wrap:wrap'
