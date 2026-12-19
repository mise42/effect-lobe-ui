export const menu = {
  variant: 'outlined',
  selectable: true,
  defaultActiveKey: 0,
  glide: true,
  marker: 'rich',
  maxMarkerSize: 20,
} as const
export function rows<T>(click: () => T) {
  return [
    { key: 0, marker: '★', label: 'Favorites', description: 'Pinned items', value: '12' },
    { key: 'recent', marker: '◷', label: 'Recent', actions: '•••', onClick: click },
    { key: 'all', marker: '▤', label: 'All items', href: '#menu' },
    { type: 'divider' as const },
    { key: 'clear', marker: '×', label: 'Clear', danger: true, disabled: true, href: '#clear' },
  ]
}
export const samples = {
  numbered: {
    marker: 'number',
    start: 3,
    interactive: 'auto',
    compact: true,
    connector: 'solid',
    extraPlacement: 'label',
    items: [
      'First draft',
      { key: 'review', label: 'Review', description: 'Check the details', extra: 'Today', value: 'Later' },
      { key: 'end', marker: '✓', markerSize: 18, label: 'Finish', children: 'Ready to share', href: '#menu' },
    ],
  },
  horizontal: {
    direction: 'horizontal',
    variant: 'filled',
    marker: 'bullet',
    selectable: true,
    activeKey: 1,
    items: ['Day', 'Week', 'Month'],
  },
  bullet: { marker: 'bullet', interactive: false, items: ['One', 'Two'] },
} as const
export const links = ['Overview', 'Details', 'Notes']
export const linkStyle = {
  display: 'inline-block',
  padding: '8px 12px',
  color: 'inherit',
  textDecoration: 'none',
}
