import { Effect, Layer } from 'effect'
import { BrowserHost } from 'effect/ui/html'
import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import './editable-text.css'
import { BasicDemo, ControlledDemo, VariantsDemo } from './editable-text-samples'

const nativeOnly = new URLSearchParams(location.search).has('native')
document.body.classList.toggle('native', nativeOnly)
if (nativeOnly) {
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
  theme.querySelector('span')!.textContent = dark ? 'Light' : 'Dark'
}

const names = ['Basic', 'Variants', 'Controlled'] as const

for (const [i, name] of names.entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2>
    <div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
}

if (!nativeOnly) {
  import('./editable-text-reference').then(({ render }) => render(names))
}

Effect.runFork(Layer.launch(BrowserHost.mount(BasicDemo, {}, document.querySelector('#Basic .effect')!)))
Effect.runFork(
  Layer.launch(BrowserHost.mount(VariantsDemo, {}, document.querySelector('#Variants .effect')!)),
)
Effect.runFork(
  Layer.launch(BrowserHost.mount(ControlledDemo, {}, document.querySelector('#Controlled .effect')!)),
)
