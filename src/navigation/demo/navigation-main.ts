import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import './navigation.css'

export const rows = {
  'tabs-rounded': 'Tabs rounded, disabled, panels',
  'tabs-square': 'Tabs square large, icon',
  'tabs-point': 'Tabs point small',
  'tabs-vertical': 'Tabs vertical',
  'tabs-overflow': 'Tabs wider than 280px',
  breadcrumb: 'Breadcrumb link, button, text',
  'breadcrumb-wrap': 'Breadcrumb wraps at 280px',
  steps: 'Steps responsive, current 1',
  'steps-status': 'Steps horizontal, error, description',
  'steps-vertical': 'Steps vertical, time',
  'steps-dot': 'Steps dot, vertical',
  'steps-guide': 'Steps without current',
} as const
export type RowName = keyof typeof rows

const nativeOnly = new URLSearchParams(location.search).has('native')
document.body.classList.toggle('native', nativeOnly)
if (nativeOnly) {
  document.querySelector('h1')!.textContent = 'Effect UI navigation'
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
if (!nativeOnly) import('./navigation-reference').then(({ render }) => render(names))
import('./navigation-samples').then(({ mount }) => mount(names))
