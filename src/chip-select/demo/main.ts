import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { ChipSelect } from 'effect-lobe-ui'
import { report, samples } from './samples'

const native = new URLSearchParams(location.search).has('native')
if (native) {
  document.body.classList.add('native')
  document.querySelector('h1')!.textContent = 'Effect UI'
  const link = document.querySelector<HTMLAnchorElement>('footer a')!
  link.href = '?'
  link.textContent = 'Compare both ↗'
}
const theme = document.querySelector<HTMLButtonElement>('#theme')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.textContent = dark ? 'Light' : 'Dark'
}

const message = UiSchema.TaggedEnum({ Changed: { value: Schema.Array(Schema.String) } })
for (const [i, { name, ...sample }] of samples.entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const Demo = Html.component({
    name: `ChipSelect${name}`,
    model: Schema.Struct({ value: Schema.Array(Schema.String), changes: Schema.Number }),
    message,
  }).make({
    init: () => ({ value: sample.value ?? sample.defaultValue ?? [], changes: 0 }),
    update: { Changed: ($, { value }) => $.evolve({ value, changes: $.model.changes + 1 }) },
    view: (h, model) =>
      h.div.children(
        ChipSelect(h, {
          props: { ...sample, value: name === 'Controlled' ? model.value : sample.value },
          onEmit: { Changed: ({ value }) => message.Changed({ value }) },
        }),
        h.output.children(report(model.value, model.changes)),
      ),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
}
if (!native) import('./reference')
