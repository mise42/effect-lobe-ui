import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Carousel, type CarouselRef } from 'effect-lobe-ui'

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
  Loop: { arrows: true, defaultIndex: 1 },
  Controlled: { arrows: true, loop: false, adaptiveHeight: true },
  Scroll: { layout: 'scroll', slideGap: 12, snap: 'mandatory' },
  Autoplay: { autoplay: 2500 },
} as const
const Change = UiSchema.TaggedEnum({ Pick: { index: Schema.Number }, Toggle: {}, Play: {} })
const reference = native ? undefined : import('./reference')
for (const [i, [name, options]] of Object.entries(samples).entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const labels = ['Dawn', 'Noon', 'Dusk']
  reference?.then(({ render }) => render(row.querySelector('.reference')!, name, options, labels))
  let api: CarouselRef | null = null
  const ref = (value: CarouselRef | null) => {
    api = value
  }
  const Demo = Html.component({
    name: `Carousel${name}`,
    model: Schema.Struct({
      index: Schema.Number,
      changes: Schema.Number,
      mounted: Schema.Boolean,
      playing: Schema.Boolean,
    }),
    message: Change,
  }).make({
    init: () => ({ index: name === 'Loop' ? 1 : 0, changes: 0, mounted: true, playing: true }),
    update: {
      Pick: ($, { index }) => $.evolve({ index, changes: $.model.changes + 1 }),
      Toggle: ($) => $.evolve({ mounted: !$.model.mounted, index: 0 }),
      Play: ($) => $.evolve({ playing: !$.model.playing }),
    },
    view: (h, m) =>
      h.div.children(
        m.mounted &&
          Carousel(h, {
            ...options,
            ref,
            ...(name === 'Controlled' && { index: m.index }),
            ...(!m.playing && { autoplay: false }),
            ariaLabel: name,
            onIndexChange: (index) => Change.Pick({ index }),
            children: labels.map((label) => h.div.class('panel').children(label)),
          }),
        h.div.class('tools').children(
          h.output.children(`${m.index + 1} / 3 · ${m.changes} changes`),
          name === 'Loop' &&
            h.button
              .on('click', () => {
                api?.goTo(0)
                return undefined
              })
              .children('Reset'),
          name === 'Autoplay' && h.button.on('click', Change.Play()).children(m.playing ? 'Pause' : 'Play'),
          name === 'Autoplay' &&
            h.button.on('click', Change.Toggle()).children(m.mounted ? 'Unmount' : 'Mount'),
        ),
      ),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
}
