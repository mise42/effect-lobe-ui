import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import './site.css'
import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Burger, Grid, Header, type BurgerItem } from 'effect-lobe-ui'

const Message = UiSchema.TaggedEnum({
  Open: { opened: Schema.Boolean },
  Select: { key: Schema.String },
  ToggleMode: {},
})
const labels = ['Overview', 'Typography', 'Colors', 'Icons', 'Motion', 'Spacing']
const items: BurgerItem<typeof Message.Type, string>[] = [
  {
    key: 'Overview',
    label: 'Overview',
    icon: [['path', { d: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z' }]],
  },
  { key: 'Typography', label: 'Typography' },
  { type: 'divider' },
  { key: 'Colors', label: 'Colors', href: '#colors' },
  { key: 'Icons', label: 'Icons', disabled: true, extra: 'Soon' },
]
const Demo = Html.component({
  name: 'SiteLayout',
  model: Schema.Struct({ open: Schema.Boolean, active: Schema.String, full: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ open: false, active: 'Overview', full: false }),
  update: {
    Open: ($, { opened }) => $.evolve({ open: opened }),
    Select: ($, { key }) => $.evolve({ active: key }),
    ToggleMode: ($) => $.evolve({ full: !$.model.full }),
  },
  view: (h, model) =>
    h.div.children(
      Header(h, {
        logo: h.strong.children('Layout Lab'),
        nav: Burger(h, {
          items,
          opened: model.open,
          fullscreen: model.full,
          activeKey: model.active,
          onOpenChange: (opened) => Message.Open({ opened }),
          onSelect: (key) => Message.Select({ key }),
          footer: h.a.attr('href', '/').children('Component Lab ↗'),
        }),
        actions: h.button
          .attr('id', 'theme')
          .children(h.span.children(document.documentElement.dataset.theme === 'dark' ? 'Light' : 'Dark')),
      }),
      h.main.children(
        h.div.class('mode').children(
          h.span.children('Burger'),
          h.button
            .attr('aria-pressed', model.full ? 'true' : 'false')
            .on('click', Message.ToggleMode())
            .children('Fullscreen'),
        ),
        h.h1.children(model.active),
        h.p.children('Grid · Up to 3 columns, 240px minimum'),
        Grid(h.div).children(
          ...labels.map((label, i) =>
            h.div
              .class('tile')
              .attr('id', label.toLowerCase())
              .children(h.small.children(`0${i + 1}`), label),
          ),
        ),
        h.p.children('Grid · Up to 4 columns, 9rem minimum, 8px gap'),
        Grid(h.div, { rows: 4, gap: 8, maxItemWidth: '9rem' }).children(
          ...labels.slice(1, 5).map((label) => h.div.class('tile').children(label)),
        ),
        h.footer.children(h.a.attr('href', '/').children('Component Lab ↗'), 'Effect UI'),
      ),
    ),
})
const fiber = Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, document.querySelector('#app')!)))
function toggleTheme(event: MouseEvent) {
  if (!(event.target instanceof Element) || !event.target.closest('#theme')) return
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('#theme span')!.textContent = dark ? 'Light' : 'Dark'
}
document.addEventListener('click', toggleTheme)
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(() => {
    document.removeEventListener('click', toggleTheme)
    return Effect.runPromise(Fiber.interrupt(fiber))
  })
}
