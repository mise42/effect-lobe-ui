import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { mount } from './native'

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
  theme.querySelector('span')!.textContent = dark ? 'Light' : 'Dark'
}

const samples = {
  Basic: { value: 32 },
  Label: { label: 'Volume', unit: '%', value: 60 },
  Step: { label: 'Offset', unit: 's', min: -1.25, max: 3.75, step: 0.25, largeStep: 1, value: 0 },
  Disabled: { disabled: true, value: 75 },
}
export type Sample = (typeof samples)[keyof typeof samples]
for (const [i, [name, sample]] of Object.entries(samples).entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  if (!native)
    import('./reference').then(({ render }) => render(row.querySelector('.reference')!, name, sample))
}
mount(samples)
