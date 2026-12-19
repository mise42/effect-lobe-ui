import { Effect, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { A, GlideHighlight, List } from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { links, linkStyle, menu, rows, samples } from './samples'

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
for (const name of ['menu', 'numbered', 'horizontal', 'bullet', 'glide'] as const) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const Demo = Html.component({ name, model: Schema.String, message: Schema.String }).make({
    init: () => '',
    update: ($, msg) => $.set(`${$.model} ${msg}`.trim().split(' ').slice(-5).join(' ')),
    view: (h, log) => {
      if (name === 'glide')
        return GlideHighlight(h, {
          children: links.map((text) =>
            A(h).attrs({ 'data-glide-row': '', href: '#glide' }).style(linkStyle).children(text),
          ),
        })
      if (name !== 'menu') return List(h, samples[name])
      return h.div.children(
        List(h, {
          ...menu,
          items: rows(() => 'item'),
          onClick: () => 'list',
          onActiveChange: (key) => `active:${key}`,
        }),
        h.small.children(log || 'Select a row'),
      )
    },
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
  if (!native) import('./reference').then(({ render }) => render(row.querySelector('.reference')!, name))
}
