import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { ImageGallery, ImageGrid, ImagePreview, ImageSelect, PreviewGroup } from 'effect-lobe-ui'
import { gallery, grid, grouped, options, still } from './data'

const native = new URLSearchParams(location.search).has('native')
if (native) {
  document.body.classList.add('native')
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

const samples = {
  ImageGrid: (h: Html.H<never>) => ImageGrid(h, grid),
  ImageGallery: (h: Html.H<never>) => ImageGallery(h, gallery),
  ImageSelect: (h: Html.H<never>) =>
    ImageSelect(h, { props: { options, defaultValue: '朝霞' }, onEmit: { Picked: () => undefined } }),
  Below: (h: Html.H<never>) => ImageGallery(h, still),
  PreviewGroup: (h: Html.H<never>) =>
    PreviewGroup(h, {
      children: h.div
        .style({ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' })
        .children(
          grouped.map((props) => h.div(ImagePreview(h, { key: props.alt, props }), h.small(props.alt))),
        ),
    }),
}
for (const [id, render] of Object.entries(samples)) {
  const row = document.createElement('section')
  row.id = id
  row.innerHTML = `<h2>${id}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const Sample = Html.component({ name: `${id}Demo`, model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: () => ({}),
    view: (h) => h.div(render(h)),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Sample, {}, row.querySelector('.effect')!)))
}
if (!native) void import('./reference')
