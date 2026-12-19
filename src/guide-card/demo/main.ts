import { Effect, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { GuideCard } from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'

const native = new URLSearchParams(location.search).has('native')
document.body.classList.toggle('native', native)
if (native) {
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

const samples = [
  {
    title: 'Welcome',
    desc: 'Explore the component gallery.',
    shadow: true,
    cover: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 84"><circle cx="54" cy="48" r="34" fill="#7c83e2"/><rect x="76" y="14" width="64" height="64" rx="16" fill="#45bcac"/></svg>')}`,
    alt: 'Shapes',
    width: 160,
    height: 84,
  },
  {
    title: 'Keyboard',
    desc: 'Press Tab to move between controls.',
    variant: 'outlined' as const,
    closable: false,
  },
  {
    title: 'Appearance',
    desc: 'Choose light or dark.',
    variant: 'borderless' as const,
    closeIconProps: { disabled: true },
  },
]
export type Sample = (typeof samples)[number]
for (const sample of samples) {
  const row = document.createElement('section')
  row.innerHTML = `<h2>${sample.variant ?? 'filled'}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const Demo = Html.component({ name: 'GuideSample', model: Schema.String, message: Schema.String }).make({
    init: () => '',
    update: ($, event) => $.model + event,
    view: (h, log) =>
      h.div(GuideCard<string>(h, { ...sample, onClose: 'close ', afterClose: 'after' }), h.output(log)),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
  if (!native) import('./reference').then(({ render }) => render(row.querySelector('.reference')!, sample))
}
