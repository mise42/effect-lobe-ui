import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { AnimatedNumber, Button, ElapsedTime } from 'effect-lobe-ui'
import { durations, decimal } from './samples'

const Message = UiSchema.TaggedEnum({ Toggle: {} })
const demo = (name: string) =>
  Html.component({
    name: `${name}Demo`,
    model: Schema.Struct({ active: Schema.Boolean }),
    message: Message,
  }).make({
    init: () => ({ active: true }),
    update: { Toggle: ($) => $.evolve({ active: !$.model.active }) },
    view: (h, { active }) => {
      const toggle = (label: string) => Button(h, { label, onPress: Message.Toggle() })
      const row = h.div.class('samples')
      if (name === 'AnimatedNumber') {
        const value = active ? 1200 : 4800.5
        return row.children(
          AnimatedNumber(h, { value }),
          AnimatedNumber(h, { value, formatter: decimal }),
          toggle(active ? 'Increase' : 'Decrease'),
        )
      }
      if (name === 'ElapsedTime')
        return row.children(ElapsedTime(h, { running: active }), toggle(active ? 'Pause' : 'Resume'))
      return row.children(durations.map((props) => ElapsedTime(h, props)))
    },
  })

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
for (const [i, name] of ['AnimatedNumber', 'ElapsedTime', 'Finished'].entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  Effect.runFork(Layer.launch(BrowserHost.mount(demo(name), {}, row.querySelector('.effect')!)))
}
if (!native) void import('./reference')
