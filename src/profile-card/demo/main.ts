import { Effect, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { ProfileCard } from 'effect-lobe-ui'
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
    name: 'Sam Lee',
    role: 'Designer',
    company: 'Studio',
    location: 'Shanghai',
    bio: 'Working with color and type.',
    tags: ['Design', '', 'Type'],
    stats: ['Projects', '', 'Stars', 'Posts', 'Teams', 'More'].map((label, i) => ({ label, value: i * 3 })),
    emailAddress: 'sam@example.org',
    phone: '+1 (202) 555-0100',
    website: 'example.org',
  },
  {
    name: 'Ana M Reyes',
    avatar: 'data:image/png,invalid',
    role: 'Writer',
    company: 'Press',
    texts: { at: '@' },
    tags: ['Books'],
    website: 'https://example.org/books',
  },
  {
    name: 'Ari',
    avatar: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#5446b8"/><circle cx="32" cy="23" r="12" fill="#fcd990"/><circle cx="32" cy="64" r="24" fill="#fcd990"/></svg>')}`,
  },
]
export type Sample = (typeof samples)[number]
for (const [i, sample] of samples.entries()) {
  const row = document.createElement('section')
  row.innerHTML = `<h2>${['Profile', 'Fallback', 'Portrait'][i]}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const Demo = Html.component({
    name: 'ProfileSample',
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: () => ({}),
    view: (h) => ProfileCard(h, { ...sample, tagRender: i === 1 ? (tag) => h.em(tag) : undefined }),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
  if (!native) import('./reference').then(({ render }) => render(row.querySelector('.reference')!, sample, i))
}
