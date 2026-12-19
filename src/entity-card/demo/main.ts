import { Effect, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { EntityCard } from 'effect-lobe-ui'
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

const image = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 120"><rect width="360" height="120" fill="#aedce4"/><circle cx="210" cy="32" r="17" fill="#fff2ba"/><path fill="#458886" d="M0 98 148 22 270 120H0"/><path fill="#285866" d="M0 110 250 53 360 85V120H0"/></svg>')}`
const samples = [
  {
    title: 'Mountain trail',
    subtitle: 'Outdoors',
    image,
    imageAspectRatio: '3 / 1',
    badge: { label: 'Open', color: 'success' as const },
    rating: 4.4,
    ratingCount: 32,
    description: 'A quiet path through the hills.',
    meta: '4 km',
    actions: [
      { label: 'Save', variant: 'solid' as const, href: '#save' },
      { label: 'Share' },
      { label: 'Map', href: '#map' },
      { label: 'More' },
    ],
  },
  {
    title: 'Lake trail',
    layout: 'horizontal' as const,
    image,
    imageAlt: 'Hills',
    rating: 6,
    ratingCount: 0,
    href: '#lake',
    actions: [{ label: 'Details', variant: 'soft' as const }],
  },
  { title: 'Forest trail', rating: -1, badge: { label: 'New' }, actions: [{ label: 'Preview' }] },
]
export type Sample = (typeof samples)[number]
for (const [i, sample] of samples.entries()) {
  const row = document.createElement('section')
  row.innerHTML = `<h2>${['Vertical', 'Horizontal', 'Custom'][i]}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const Demo = Html.component({ name: 'EntitySample', model: Schema.String, message: Schema.String }).make({
    init: () => '',
    update: ($, value) => $.model + value,
    view: (h, log) =>
      h.div(
        EntityCard<string>(h, {
          ...sample,
          onClick: i === 0 ? 'card ' : undefined,
          onAction: i === 1 ? undefined : (_, n) => `action${n} `,
          actions: sample.actions.map((action, n) => ({
            ...action,
            onClick: i === 0 && n === 0 ? 'save ' : undefined,
          })),
          badgeRender: i === 2 ? ({ label }) => h.em(label) : undefined,
          actionRender:
            i === 2
              ? (action, { button, variant }) => button.attr('data-variant', variant).children(action.label)
              : undefined,
        }),
        h.output(log),
      ),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
  if (!native) import('./reference').then(({ render }) => render(row.querySelector('.reference')!, sample, i))
}
