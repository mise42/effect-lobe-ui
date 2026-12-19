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
    name: 'Web source',
    text: 'Shared standards',
    props: {
      url: 'https://www.w3.org/TR/',
      title: 'Web standards',
      snippet: 'Technical reports and recommendations for the web.',
    },
  },
  {
    name: 'Custom label',
    text: 'Reading list',
    props: {
      label: 'MDN',
      url: 'https://developer.mozilla.org/',
      source: 'MDN Web Docs',
      title: 'Web development',
      texts: { source: 'Read {marker}', openSource: 'Visit MDN' },
    },
  },
  {
    name: 'Text only',
    text: 'Field notes',
    props: { index: 3, source: 'Notebook', snippet: 'An offline reference.', url: 'file:///notes' },
  },
]
export type Sample = (typeof samples)[number]
for (const { name } of samples) {
  const row = document.createElement('section')
  row.innerHTML = `<h2>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
}
mount(samples)
if (!native) import('./reference').then(({ render }) => render(samples))
