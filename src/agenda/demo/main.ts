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

const samples = [
  {
    title: 'Open studio',
    days: [
      {
        date: '2026-03-08',
        label: 'Today',
        events: [
          { title: 'Print exhibition', location: 'Gallery', description: 'A selection of new prints.' },
          { title: 'Color workshop', speaker: 'Sam Lee', time: '10:30', tone: 'positive' as const },
          { title: 'Lunch', time: '12:00', tone: 'default' as const },
        ],
      },
      { date: '2026-03-09' },
    ],
  },
  {
    locale: 'zh-CN',
    texts: { allDay: '全天', empty: '暂无安排' },
    classNames: { event: 'session' },
    styles: { event: { paddingInline: '10px' } },
    days: [
      {
        date: '2026-04-02',
        events: [
          { title: '展览', tone: 'info' as const },
          { title: '讲座', time: '14:00', tone: 'warning' as const },
          { title: '闭馆', time: '18:00', tone: 'negative' as const },
        ],
      },
      { date: '待定', events: [] },
    ],
  },
]
export type Sample = (typeof samples)[number]
for (const label of ['Schedule', 'Localized']) {
  const row = document.createElement('section')
  row.innerHTML = `<h2>${label}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
}
if (!native) import('./reference').then(({ render }) => render(samples))
import('./samples').then(({ mount }) => mount(samples))
