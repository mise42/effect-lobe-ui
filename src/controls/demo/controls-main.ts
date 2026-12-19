import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import './controls.css'

export const rows = {
  loading: 'Button loading',
  icon: 'Button icon, icon only',
  danger: 'Button danger',
  collapse: 'Button text, block',
  links: 'Button links, sizes',
  rich: 'Button rich label, link',
  compact: 'Input small, clear, IME',
  password: 'InputPassword',
  search: 'Input large, auto theme',
  submit: 'Input number, outlined',
  segmented: 'Segmented',
} as const
export type RowName = keyof typeof rows

const nativeOnly = new URLSearchParams(location.search).has('native')
document.body.classList.toggle('native', nativeOnly)
if (nativeOnly) {
  document.querySelector('h1')!.textContent = 'Effect UI controls'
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
if (!nativeOnly) import('./controls-reference').then(({ render }) => render(names))
import('./controls-samples').then(({ mount }) => mount(names))
