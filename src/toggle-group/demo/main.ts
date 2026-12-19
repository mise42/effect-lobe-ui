import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { ToggleGroup } from 'effect-lobe-ui'
import { options, formats, locked } from './samples'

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

const Change = UiSchema.TaggedEnum({ Changed: { values: Schema.Array(Schema.String) } })
for (const [i, name] of ['Single', 'Multiple', 'Disabled'].entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const Demo = Html.component({
    name: `Toggle${name}`,
    model: Schema.Struct({ values: Schema.Array(Schema.String), changes: Schema.Number }),
    message: Change,
  }).make({
    init: () => ({
      values: [name === 'Multiple' ? 'italic' : name === 'Single' ? 'left' : 'grid'],
      changes: 0,
    }),
    update: { Changed: ($, { values }) => $.evolve({ values, changes: $.model.changes + 1 }) },
    view: (h, m) =>
      h.div.children(
        name === 'Multiple'
          ? ToggleGroup(h, {
              ariaLabel: 'Format',
              multiple: true,
              options: formats,
              value: m.values,
              onChange: (values) => Change.Changed({ values }),
            })
          : ToggleGroup(h, {
              ...(name === 'Single'
                ? { ariaLabel: 'Alignment', options }
                : {
                    ariaLabel: 'Layout',
                    options: locked,
                    disabled: true,
                    variant: 'borderless',
                    size: 'small',
                  }),
              value: m.values[0],
              onChange: (value) => Change.Changed({ values: [value] }),
            }),
        h.output.children(`${m.values.join(', ') || 'none'} · ${m.changes} changes`),
      ),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
}
if (!native) import('./reference')
