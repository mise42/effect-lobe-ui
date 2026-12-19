import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { ComparisonTable } from 'effect-lobe-ui'

const native = new URLSearchParams(location.search).has('native')
if (native) {
  document.body.classList.add('native')
  document.querySelector('h1')!.textContent = 'Effect UI'
  const link = document.querySelector<HTMLAnchorElement>('footer a')!
  link.href = '?'
  link.textContent = 'Compare both ↗'
}
const theme = document.querySelector('#theme')!
theme.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.textContent = dark ? 'Light' : 'Dark'
})

const samples = {
  Highlight: {
    title: 'Audio formats',
    highlight: 1,
    options: ['MP3', 'FLAC', 'WAV'],
    rows: [
      { feature: 'Lossless', values: [false, true, true] },
      { feature: 'Size (KB)', values: [0, 1234.567, '2400'] },
      { feature: 'Notes', values: ['', null] },
    ],
  },
  Custom: {
    highlight: 0,
    recommendedLabel: 'Default',
    featureLabel: 'Setting',
    options: ['Light', 'Dark'],
    classNames: { root: 'custom', table: 'settings' },
    styles: { root: { borderRadius: '4px' } },
    style: { borderRadius: '8px' },
    rows: [{ feature: 'Contrast', values: ['Normal', 'High', 'Extra'] }],
  },
  Scroll: {
    options: ['Extra small', 'Small', 'Medium', 'Large', 'Extra large', 'Full width'],
    rows: [{ feature: 'Width', values: [320, 480, 768, 1024, 1440, '100%'] }],
  },
}
const reference = native ? undefined : import('./reference')
for (const [i, [name, props]] of Object.entries(samples).entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  reference?.then(({ render }) => render(row.querySelector('.reference')!, props))
  const Demo = Html.component({
    name: `Comparison${name}`,
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: () => ({}),
    view: (h) =>
      ComparisonTable(h, {
        ...props,
        badgeRender: name === 'Custom' ? (label) => h.em.children(label) : undefined,
      }),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
}
