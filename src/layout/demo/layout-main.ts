import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import './layout.css'

export const rows = {
  stacks: 'Flexbox gap 8 / 12 / 16',
  center: 'Center, 32 × 32',
  toolbar: 'horizontal, space-between',
  chips: 'horizontal, wrap, gap 8',
  actions: 'justify flex-end, gap 8',
  section: 'as section, flex 1, padding',
  'text-type': 'Text type, fontSize 12',
  'text-heading': 'Text as h2 / p, strong',
  ellipsis: 'Text ellipsis, tooltip',
  'ellipsis-rows': 'ellipsis rows, wordBreak',
  'text-misc': 'Text code, align right',
  'block-outlined': 'Block outlined',
  'block-variants': 'Block filled, borderless, shadow',
  'block-clickable': 'Block clickable',
  'header-full': 'PageHeader with action',
  'header-title': 'PageHeader title only',
  'header-mark': 'PageHeader with mark',
} as const
export type RowName = keyof typeof rows

const nativeOnly = new URLSearchParams(location.search).has('native')
document.body.classList.toggle('native', nativeOnly)
if (nativeOnly) {
  document.querySelector('h1')!.textContent = 'Effect UI layout'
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
if (!nativeOnly) import('./layout-reference').then(({ render }) => render(names))
import('./layout-samples').then(({ mount }) => mount(names))
