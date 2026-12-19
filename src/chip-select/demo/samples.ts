export const samples = [
  {
    name: 'Controlled',
    label: 'Days',
    options: ['Mon', { value: 'Tue', disabled: true }, { value: 'Wed', label: 'Wednesday' }, 'Thu', 'Fri'],
    value: ['Fri'],
    defaultValue: ['Mon'],
  },
  {
    name: 'Uncontrolled',
    options: ['Circle', 'Square', 'Triangle'],
    defaultValue: ['Square'],
    texts: { selected: 'Picked: {count}' },
  },
  {
    name: 'Fixed',
    label: 'Size',
    options: ['Small', 'Medium', 'Large'],
    value: ['Medium'],
    showCount: false,
  },
  {
    name: 'Disabled',
    label: 'Colors',
    options: ['Red', 'Green', 'Blue'],
    defaultValue: ['Green', 'Blue'],
    disabled: true,
  },
]

export const report = (value: readonly string[], changes: number) =>
  `${value.join(', ') || 'none'} · ${changes} changes`
