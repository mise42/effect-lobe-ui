const params = new URLSearchParams(location.search)
export const auth = params.has('auth')
export const loading = params.has('loading')
export const initial = '/library/colors/blue'
export const library = {
  key: 'library',
  label: 'Library',
  href: '/library',
  items: [
    { href: '/library', label: 'Overview' },
    { href: '/library/colors', label: 'Colors' },
  ],
  groups: [{ key: 'more', label: 'More', items: [{ label: 'Typography', href: '/type' }] }],
}
export const other = {
  key: 'help',
  label: 'Help',
  items: [{ label: 'Documentation', href: 'https://example.org/docs', external: true }],
}
export const home = { label: 'Home', href: '/', badge: 3 }
export const intro = {
  title: 'Welcome',
  description: 'Choose a display name to continue.',
  brand: 'Studio',
  footer: 'Display names can be changed later.',
  loading,
}
export function theme(mode: string) {
  document.documentElement.dataset.theme =
    mode === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode
}
