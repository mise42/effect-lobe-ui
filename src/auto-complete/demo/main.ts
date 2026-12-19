import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { AutoComplete, Button } from 'effect-lobe-ui'
import { search, states } from './samples'

const Msg = UiSchema.TaggedEnum({
  Change: { value: Schema.String },
  Search: { value: Schema.String },
  Open: { open: Schema.Boolean },
  Replace: {},
})
const Controlled = Html.component({
  name: 'ControlledSearch',
  model: Schema.Struct({
    value: Schema.String,
    open: Schema.Boolean,
    changes: Schema.Number,
    searches: Schema.Number,
    query: Schema.String,
  }),
  message: Msg,
}).make({
  init: () => ({ value: '', open: false, changes: 0, searches: 0, query: '' }),
  update: {
    Change: ($, { value }) => $.evolve({ value, changes: $.model.changes + 1 }),
    Search: ($, { value }) => $.evolve({ query: value, searches: $.model.searches + 1 }),
    Open: ($, { open }) => $.evolve({ open }),
    Replace: ($) => $.evolve({ value: '上海', open: false }),
  },
  view: (h, m) =>
    h.div.class('examples').children(
      AutoComplete(h, {
        ...search,
        ariaLabel: '城市',
        value: m.value,
        open: m.open,
        onChange: (value) => Msg.Change({ value }),
        onSearch: (value) => Msg.Search({ value }),
        onOpenChange: (open) => Msg.Open({ open }),
      }),
      h.output.children(`更改 ${m.changes} · 搜索 ${m.searches}：${m.query}`),
      Button(h, { label: '设为上海', onPress: Msg.Replace() }),
    ),
})
const States = Html.component({ name: 'SearchStates', model: Schema.Struct({}), message: Schema.Never }).make(
  {
    init: () => ({}),
    update: {},
    view: (h) =>
      h.div
        .class('examples')
        .children(states.map((props, index) => AutoComplete(h, { ...props, key: String(index) }))),
  },
)
const fiber = Effect.runFork(
  Layer.launch(
    Layer.mergeAll(
      BrowserHost.mount(Controlled, {}, document.querySelector('#Controlled .effect')!),
      BrowserHost.mount(States, {}, document.querySelector('#States .effect')!),
    ),
  ),
)
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
}

const theme = document.querySelector<HTMLButtonElement>('#theme')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.textContent = dark ? 'Light' : 'Dark'
}
if (new URLSearchParams(location.search).has('native')) {
  document.body.classList.add('native')
  document.querySelector('h1')!.textContent = 'Effect UI'
  const link = document.querySelector<HTMLAnchorElement>('footer a')!
  link.href = '?'
  link.textContent = 'Compare both ↗'
} else import('./reference')
