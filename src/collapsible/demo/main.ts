import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Collapsible } from 'effect-lobe-ui'

const Message = UiSchema.TaggedEnum({ Toggle: {} })
const Demo = Html.component({
  name: 'CollapsibleDemo',
  props: Schema.Struct({ keepMounted: Schema.Boolean }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ open: true }),
  update: { Toggle: ($) => $.evolve({ open: !$.model.open }) },
  view: (h, { open }) =>
    h.div.children(
      h.button
        .attr('aria-expanded', open ? 'true' : 'false')
        .on('click', Message.Toggle())
        .children(open ? '收起' : '展开'),
      Collapsible(h, {
        open,
        keepMounted: h.props.keepMounted,
        contentStyle: 'padding-top:12px',
        children: h.label.children('名称 ', h.input.attr('placeholder', '未命名')),
      }),
    ),
})
const fibers = Array.from(document.querySelectorAll('section'), (section) =>
  Effect.runFork(
    Layer.launch(
      BrowserHost.mount(Demo, { keepMounted: section.id === 'keep' }, section.querySelector('.effect')!),
    ),
  ),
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
