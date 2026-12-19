import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Tree } from 'effect-lobe-ui'
import { sample } from './data'

const keys = Schema.Array(Schema.String)
const Msg = UiSchema.TaggedEnum({ Expand: { keys }, Select: { keys }, Check: { keys } })
const Demo = Html.component({
  name: 'TreeDemo',
  props: Schema.Struct({ id: Schema.String }),
  model: Schema.Struct({ expanded: keys, selected: keys, checked: keys }),
  message: Msg,
}).make({
  init: () => ({ expanded: ['a'], selected: ['notes'], checked: ['notes'] }),
  update: {
    Expand: ($, { keys }) => $.evolve({ expanded: keys }),
    Select: ($, { keys }) => $.evolve({ selected: keys }),
    Check: ($, { keys }) => $.evolve({ checked: keys }),
  },
  view: (h, m) =>
    Tree(h, {
      props: {
        ...sample(h.props.id),
        ...(h.props.id === 'multiple'
          ? { expandedKeys: m.expanded, selectedKeys: m.selected }
          : h.props.id === 'checks'
            ? { checkedKeys: m.checked }
            : {}),
      },
      onEmit: {
        Expanded: ({ keys }) => Msg.Expand({ keys }),
        Selected: ({ keys }) => Msg.Select({ keys }),
        Checked: ({ keys }) => Msg.Check({ keys }),
      },
    }),
})
const fibers = Array.from(document.querySelectorAll('section'), (section) =>
  Effect.runFork(Layer.launch(BrowserHost.mount(Demo, { id: section.id }, section.querySelector('.effect')!))),
)
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(() => Effect.runPromise(Fiber.interruptAll(fibers)))
}
const theme = document.querySelector<HTMLButtonElement>('#theme')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.querySelector('span')!.textContent = dark ? 'Light' : 'Dark'
}
if (new URLSearchParams(location.search).has('native')) {
  document.body.classList.add('native')
  document.querySelector('h1')!.textContent = 'Effect UI'
  const link = document.querySelector('footer a')!
  link.setAttribute('href', '?')
  link.textContent = 'Compare both ↗'
} else import('./reference')
