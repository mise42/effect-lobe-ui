import { Effect, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { FileTypeIcon, Icon } from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'

const rows = {
  File: [{ filetype: 'pdf', color: '#e54d2e' }, { filetype: 'json' }, { filetype: 'xyzzy' }, {}],
  Folder: [{ type: 'folder' }, { type: 'folder', filetype: 'audio', color: '#16846b' }],
  Mono: [
    { variant: 'mono', filetype: 'md', size: 32 },
    { variant: 'mono', type: 'folder', filetype: 'src' },
  ],
  Overlay: [
    { filetype: 'txt', size: 64 },
    { type: 'folder', filetype: 'txt', size: 64 },
  ],
} as const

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
for (const [name, samples] of Object.entries(rows)) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const Demo = Html.component({ name, model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: () => ({}),
    view: (h) =>
      h.div.style({ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }).children(
        ...samples.map((sample) =>
          FileTypeIcon(h, {
            ...sample,
            label: 'filetype' in sample ? sample.filetype : undefined,
            icon:
              name === 'Overlay'
                ? Icon(h, { icon: [['path', { d: 'M20 6 9 17l-5-5' }]], color: 'white' })
                : undefined,
          }),
        ),
      ),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
  if (!native)
    import('./reference').then(({ render }) =>
      render(row.querySelector('.reference')!, samples, name === 'Overlay'),
    )
}
