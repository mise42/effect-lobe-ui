import 'effect-lobe-ui/style.css'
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

export const cover = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 128"><path fill="#24365b" d="M0 0h400v128H0z"/><circle cx="272" cy="58" r="41" fill="#ffd69a"/><path fill="#5579a2" d="M0 90L98 24l134 76 110-52 58 40v40H0z"/><path fill="#324f76" d="M0 128L180 68l96 32 124-42v70z"/></svg>')}`
const samples = [
  {
    title: 'Landscape studies',
    date: '2026-03-08',
    time: '10:00 AM',
    venue: 'Gallery',
    host: 'Studio',
    image: cover,
    description: 'An introduction to light and color.',
    tags: ['Art', '', 'Workshop'],
    attendees: 1234,
  },
  {
    title: 'Open studio',
    date: 'To be announced',
    time: '6 PM',
    host: 'Alex',
    attendees: 0,
    actionLabel: 'Join',
    texts: { hostedBy: 'With {host}', going: 'Guests: {count}', date: 'TBD' },
    tags: ['', 'Print'],
    classNames: { date: 'calendar' },
    styles: { date: { inlineSize: '60px' } },
  },
  { title: '展览', date: '2026-04-02', locale: 'zh-CN', image: 'data:image/png,invalid', attendees: NaN },
]
export type Sample = (typeof samples)[number]
for (const label of ['Cover', 'Custom', 'Image fallback']) {
  const row = document.createElement('section')
  row.innerHTML = `<h2>${label}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
}
if (!native) import('./reference').then(({ render }) => render(samples))
import('./samples').then(({ mount }) => mount(samples))
