import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { SortableList } from 'effect-lobe-ui'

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

const Items = Schema.Array(
  Schema.Struct({ id: Schema.Union([Schema.Number, Schema.String]), label: Schema.String }),
)
const items = [
  { id: 0, label: 'Amber' },
  { id: 'b', label: 'Blue' },
  { id: 2, label: 'Coral' },
]
const Message = UiSchema.TaggedEnum({ Change: { items: Items } })
const reference = native ? undefined : import('./reference')
for (const [i, name] of ['Controlled', 'Refused'].entries()) {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const accept = i === 0
  reference?.then(({ render }) => render(row.querySelector('.reference')!, items, accept))
  const Demo = Html.component({
    name: `Sortable${name}`,
    model: Schema.Struct({ items: Items, changes: Schema.Number }),
    message: Message,
  }).make({
    init: () => ({ items, changes: 0 }),
    update: {
      Change: ($, next) =>
        $.evolve({ items: accept ? next.items : $.model.items, changes: $.model.changes + 1 }),
    },
    view: (h, m) =>
      h.div.children(
        SortableList(h, {
          items: m.items,
          gap: accept ? undefined : 4,
          onChange: (items) => Message.Change({ items }),
          renderItem: ({ label }, { Item, DragHandle }) =>
            Item({
              variant: accept ? 'outlined' : 'filled',
              gap: accept ? 12 : undefined,
              align: accept ? 'stretch' : undefined,
              children: [DragHandle({ label: `Move ${label}` }), label],
            }),
          renderOverlay: accept ? undefined : ({ label }, { Item }) => Item({ children: `Moving ${label}` }),
        }),
        h.output.children(`Requests: ${m.changes}`),
      ),
  })
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, row.querySelector('.effect')!)))
}
