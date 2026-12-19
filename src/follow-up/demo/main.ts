import { mount } from './samples'
import '../../../demo/lab.css'

const native = new URLSearchParams(location.search).has('native')
document.body.classList.toggle('native', native)
if (native) {
  document.querySelector('h1')!.textContent = 'Effect UI'
  const link = document.querySelector('footer a')!
  link.setAttribute('href', '?')
  link.textContent = 'Compare both ↗'
}
const theme = document.querySelector<HTMLButtonElement>('#theme')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.textContent = dark ? 'Light' : 'Dark'
}

const samples = [
  {
    name: 'Suggestions',
    title: 'Try next',
    items: ['Show examples', 'Explain the trade-offs', 'Compare options'],
  },
  {
    name: 'Custom messages',
    items: [
      { key: 0, label: 'More', message: 'Tell me more' },
      { key: 'next', label: 'Next step' },
    ],
  },
  { name: 'Rich label', items: ['Summary'], rich: true },
]
export type Sample = (typeof samples)[number]
for (const { name } of samples) {
  const row = document.createElement('section')
  row.innerHTML = `<h2>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
}
mount(samples)
if (!native) import('./reference').then(({ render }) => render(samples))
