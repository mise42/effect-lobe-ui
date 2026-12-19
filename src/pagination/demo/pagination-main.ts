import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import './pagination.css'

export const rows = {
  basic: 'Basic, total, jump & jumper',
  boundaries: 'Boundaries: total 0/1/50/51/120 & hideOnSinglePage',
  'size-changer': 'Page size clamp & custom options',
  'quick-jumper': 'Quick jumper with goButton',
  simple: 'Simple mode (editable & readOnly)',
  'small-less': 'Small size & showLessItems',
  'align-responsive': 'Align end & responsive (< 576px)',
  disabled: 'Disabled (buttons, select, jumper)',
} as const
export type RowName = keyof typeof rows

const nativeOnly = new URLSearchParams(location.search).has('native')
document.body.classList.toggle('native', nativeOnly)
if (nativeOnly) {
  document.querySelector('h1')!.textContent = 'Effect UI pagination'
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
if (!nativeOnly) import('./pagination-reference').then(({ render }) => render(names))
import('./pagination-samples').then(({ mount }) => mount(names))
