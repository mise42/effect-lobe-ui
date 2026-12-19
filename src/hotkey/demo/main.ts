import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { Hotkey, type HotkeyProps } from 'effect-lobe-ui'

const samples: Record<string, HotkeyProps> = {
  Auto: { keys: 'mod+shift+k' },
  Apple: { keys: 'shift+alt+commandorcontrol+enter', isApple: true },
  Windows: { keys: 'shift+alt+commandorcontrol+enter', isApple: false },
  Compact: { keys: 'ctrl+meta+tab+backspace', compact: true, isApple: true, variant: 'outlined' },
  Borderless: { keys: 'meta+left+up+right+down+space', isApple: false, variant: 'borderless' },
  Plus: { keys: 'control++', isApple: false, variant: 'outlined' },
  Mouse: { keys: 'left-click+middle-click+right-double-click', label: '左键、滚轮键、右键双击' },
  Inverse: { keys: 'alt+slash', isApple: false, inverseTheme: true },
}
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
Object.entries(samples).forEach(([name, options], i) => {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const sample = Html.component({ name, model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: () => ({}),
    view: (h) => Hotkey(h, options),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(sample, {}, row.querySelector('.effect')!)))
})
if (!native) import('./reference').then(({ render }) => render(samples))
