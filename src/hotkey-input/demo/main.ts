import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { HotkeyInput } from 'effect-lobe-ui'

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
  Controlled: {
    value: 'alt+j',
    resetValue: 'alt+r',
    allowClear: true,
    hotkeyConflicts: ['alt+shift+k', 'alt+r'],
    isApple: false,
  },
  Empty: { placeholder: 'Press a shortcut', variant: 'filled' as const, allowReset: false },
  Fixed: { value: 'shift+p', variant: 'borderless' as const, allowReset: false },
  Apple: { value: 'mod+k', isApple: true, shadow: true, allowClear: true, allowReset: false },
  Disabled: { value: 'alt+enter', disabled: true, allowClear: true },
}
const reference = native ? undefined : import('./reference')
for (const [i, [name, options]] of Object.entries(samples).entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  reference?.then(({ render }) => render(row.querySelector('.reference')!, name, options))
  const Demo = Html.component({
    name: `HotkeyInput${name}`,
    model: Schema.Struct({
      value: Schema.String,
      changes: Schema.Number,
      last: Schema.String,
      focus: Schema.Number,
      blur: Schema.Number,
    }),
    message: Schema.String,
  }).make({
    init: () => ({ value: 'value' in options ? options.value : '', changes: 0, last: '', focus: 0, blur: 0 }),
    update: ($, event) => {
      if (event === 'focus' || event === 'blur') return $.evolve({ [event]: $.model[event] + 1 })
      if (event.startsWith('change:'))
        return $.evolve({ value: event.slice(7), changes: $.model.changes + 1 })
      return $.evolve({ last: event })
    },
    view: (h, m) =>
      h.div
        .attrs({
          'data-changes': String(m.changes),
          'data-last': m.last,
          'data-value': m.value,
          'data-focus': String(m.focus),
          'data-blur': String(m.blur),
        })
        .children(
          HotkeyInput(h, {
            ...options,
            ...('value' in options && name !== 'Fixed' && { value: m.value }),
            ariaLabel: name,
            onFocus: () => 'focus',
            onBlur: () => 'blur',
            onChange: (value) => `change:${value}`,
            onClear: (value) => `clear:${value}`,
            onConflict: (value) => `conflict:${value}`,
            onReset: (previous, value) => `reset:${previous}:${value}`,
          }),
        ),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
}
