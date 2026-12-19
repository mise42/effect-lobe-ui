import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Button, ImagePreview } from 'effect-lobe-ui'
import { broken, sunrise, twilight } from './image-data'

// Kit derives trigger IDs from the component path. Give the independent roots distinct names.
const sample = (name: string, props: typeof sunrise | typeof twilight) =>
  Html.component({ name, model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: () => ({}),
    view: (h) => ImagePreview(h, { props }),
  })

const Message = UiSchema.TaggedEnum({ Toggle: {} })
const Fallback = Html.component({
  name: 'ImageFallbackDemo',
  model: Schema.Struct({ failed: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ failed: true }),
  update: { Toggle: ($) => $.evolve({ failed: !$.model.failed }) },
  view: (h, { failed }) =>
    h.div
      .attr('style', 'display: grid; justify-items: start; gap: 12px')
      .children(
        ImagePreview(h, { props: { src: failed ? broken : sunrise.src, alt: '远山' } }),
        Button(h, { label: failed ? '恢复图片' : '图片失效', onPress: Message.Toggle() }),
      ),
})

const nativeOnly = new URLSearchParams(location.search).has('native')
if (nativeOnly) {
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

for (const [i, id] of ['Preview', 'Original', 'Fallback'].entries()) {
  const row = document.createElement('section')
  row.id = id
  row.innerHTML = `<h2><small>0${i + 1}</small>${id}</h2>
    <div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
}
if (!nativeOnly) import('./image-reference').then(({ render }) => render())
const slot = (id: string) => document.querySelector(`#${id} .effect`)!
Effect.runFork(
  Layer.launch(
    Layer.mergeAll(
      BrowserHost.mount(sample('ImagePreviewDemo', sunrise), {}, slot('Preview')),
      BrowserHost.mount(sample('ImageOriginalDemo', twilight), {}, slot('Original')),
      BrowserHost.mount(Fallback, {}, slot('Fallback')),
    ),
  ),
)
