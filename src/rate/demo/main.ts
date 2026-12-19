import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Rate } from 'effect-lobe-ui'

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
  Whole: { defaultValue: 2 },
  Controlled: { allowHalf: true, label: 'Your rating', showValue: true },
  Refused: { value: 2, showValue: true },
  ReadOnly: { value: 3.75, readOnly: true, showValue: true, reviewCount: 1284 },
  Disabled: { value: 3, disabled: true },
  Custom: {
    count: 4,
    defaultValue: 1,
    size: 26,
    gap: 6,
    color: '#e84b77',
    character: ({ part }: { part: string }) => (part === 'fill' ? '♥' : '♡'),
  },
}
const Change = UiSchema.TaggedEnum({ Pick: { value: Schema.Number } })
const reference = native ? undefined : import('./reference')
for (const [i, [name, options]] of Object.entries(samples).entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  reference?.then(({ render }) => render(row.querySelector('.reference')!, name, options))
  const Demo = Html.component({
    name: `Rate${name}`,
    model: Schema.Struct({ value: Schema.Number, changes: Schema.Number }),
    message: Change,
  }).make({
    init: () => ({ value: 2.5, changes: 0 }),
    update: { Pick: ($, { value }) => $.evolve({ value, changes: $.model.changes + 1 }) },
    view: (h, m) =>
      h.div.children(
        Rate(h, {
          ...options,
          ...(name === 'Controlled' && { value: m.value }),
          ariaLabel: name === 'ReadOnly' ? undefined : name,
          onChange: (value) => Change.Pick({ value }),
        }),
        name === 'Refused' && h.output.children(`Requests: ${m.changes}`),
      ),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
}
