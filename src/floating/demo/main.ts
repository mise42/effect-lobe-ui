import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { FloatingPanel, FloatingSheet, Button } from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import './style.css'
import { params, panel, sheet } from './options'

const theme = document.querySelector('button')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.textContent = dark ? 'Light' : 'Dark'
}
if (params.has('native')) document.body.classList.add('native')
else import('./reference')

const Msg = UiSchema.TaggedEnum({
  Panel: { open: Schema.Boolean },
  Sheet: { open: Schema.Boolean },
  Closed: {},
  Snap: { point: Schema.Number },
})
const Demo = Html.component({
  name: 'FloatingDemo',
  model: Schema.Struct({
    panel: Schema.Boolean,
    sheet: Schema.Boolean,
    closed: Schema.Number,
    point: Schema.Number,
  }),
  message: Msg,
}).make({
  init: () => ({ panel: false, sheet: false, closed: 0, point: 120 }),
  update: {
    Panel: ($, { open }) => $.evolve({ panel: open }),
    Sheet: ($, { open }) => $.evolve({ sheet: open, point: 120 }),
    Closed: ($) => $.evolve({ closed: $.model.closed + 1 }),
    Snap: ($, { point }) => $.evolve({ point }),
  },
  view: (h, m) =>
    h.div(
      h.div
        .class('floating-tools')
        .children(
          FloatingPanel(h, {
            ...panel,
            open: m.panel,
            trigger: '打开浮窗',
            onOpen: Msg.Panel({ open: true }),
            onClose: Msg.Panel({ open: false }),
            afterClose: Msg.Closed(),
            content: [h.div.class('floating-copy').children('拖动边缘或角落可调整大小。')],
          }),
          Button(h, { label: '打开底部面板', onPress: Msg.Sheet({ open: true }) }),
        ),
      h.div
        .class('floating-stage')
        .children(
          FloatingSheet(h, {
            ...sheet,
            open: m.sheet,
            activeSnapPoint: m.point,
            onSnapPointChange: (point) => Msg.Snap({ point }),
            onClose: Msg.Sheet({ open: false }),
            headerActions: [Button(h, { label: '关闭', onPress: Msg.Sheet({ open: false }) })],
            content: [h.div.class('floating-copy').children('向上拖动展开，向下拖动收起。')],
          }),
        ),
      h.output.children(`浮窗已关闭 ${m.closed} 次`),
    ),
})
const fiber = Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, document.querySelector('.effect')!)))
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
}
