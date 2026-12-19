export const counts = [
  { value: 'all', label: 'All', count: 12, content: 'All items' },
  { value: 'saved', label: 'Saved', count: 0, content: 'No saved items' },
  { value: 'recent', label: 'Recent', content: 'Recently viewed' },
]
export const overflow = Array.from({ length: 8 }, (_, i) => ({
  value: String(i),
  label: `Group ${i + 1}`,
  content: `Items in group ${i + 1}`,
}))
