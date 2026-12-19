import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'

export const rows = {
  linked: 'Linked heading',
  refresh: 'Refresh with actions',
  nested: 'Nested frame',
  bleed: 'Bleed and chart',
  initial: 'First load',
} as const
export type RowName = keyof typeof rows

const nativeOnly = new URLSearchParams(location.search).has('native')
document.body.classList.toggle('native', nativeOnly)
if (nativeOnly) {
  document.querySelector('h1')!.textContent = document.title.split(' · ')[0]
  document.querySelector('main > p')!.textContent = 'Standalone demo · No React loaded.'
  const link = document.querySelector('footer a')!
  link.setAttribute('href', '?')
  link.textContent = 'Compare both ↗'
}
const theme = document.querySelector<HTMLButtonElement>('#theme')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.querySelector('span')!.textContent = dark ? 'Light' : 'Dark'
}

const names = Object.keys(rows) as RowName[]
for (const [i, name] of names.entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>${String(i + 1).padStart(2, '0')}</small>${rows[name]}</h2>
    <div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
}
if (!nativeOnly) import('./reference').then(({ render }) => render(names))
import('./samples').then(({ mount }) => mount(names))
