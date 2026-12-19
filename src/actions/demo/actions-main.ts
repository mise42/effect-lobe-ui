import { Effect, Layer } from 'effect'
import { BrowserHost } from 'effect/ui/html'
import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import './actions-lab.css'
import { ActionIconDemo, IconDemo, PopoverDemo } from './actions-samples'
import { PopoverOptionsDemo } from './actions-extra'

const nativeOnly = new URLSearchParams(location.search).has('native')
document.body.classList.toggle('native', nativeOnly)
const theme = document.querySelector<HTMLButtonElement>('#theme')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.querySelector('span')!.textContent = dark ? 'Light' : 'Dark'
}

const names = ['Icon', 'Popover', 'ActionIcon'] as const
for (const [i, name] of names.entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2>
    <div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
}
const options = document.createElement('section')
options.id = 'PopoverOptions'
document.querySelector('#matrix')!.after(options)
if (!nativeOnly) import('./actions-reference').then(({ render }) => render(names))

const slot = (name: string) => document.querySelector(`#${name} .effect`)!
Effect.runFork(
  Layer.launch(
    Layer.mergeAll(
      BrowserHost.mount(IconDemo, {}, slot('Icon')),
      BrowserHost.mount(PopoverDemo, {}, slot('Popover')),
      BrowserHost.mount(ActionIconDemo, {}, slot('ActionIcon')),
      BrowserHost.mount(PopoverOptionsDemo, {}, options),
    ),
  ),
)
