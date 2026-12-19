import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Button, Confirm, ConfirmAction, ConfirmActionError, Drawer } from 'effect-lobe-ui'
import { instructions, shortcuts, simulate } from './overlays-data'

const Actions = ConfirmAction.toLayer(({ action }) =>
  Effect.tryPromise({
    try: () => simulate(action),
    catch: (error) => new ConfirmActionError({ message: (error as Error).message }),
  }),
)

const DrawerMessage = UiSchema.TaggedEnum({
  Opened: {},
  Closed: {},
  OpenedNested: {},
  ClosedNested: {},
  Confirmed: { action: Schema.String },
})

const DrawerDemo = Html.component({
  name: 'DrawerDemo',
  model: Schema.Struct({
    open: Schema.Boolean,
    nested: Schema.Boolean,
    log: Schema.String,
  }),
  message: DrawerMessage,
}).make({
  init: () => ({ open: false, nested: false, log: '' }),
  update: {
    Opened: ($) => $.evolve({ open: true }),
    Closed: ($) => $.evolve({ open: false, nested: false }),
    OpenedNested: ($) => $.evolve({ nested: true }),
    ClosedNested: ($) => $.evolve({ nested: false }),
    Confirmed: ($, { action }) => $.evolve({ open: false, log: `已确认：${action}` }),
  },
  view: (h, model) =>
    h.div.class('overlays-demo').children(
      Drawer(h, {
        key: 'outer',
        open: model.open,
        title: '抽屉示例',
        trigger: '打开抽屉',
        onOpen: DrawerMessage.Opened(),
        onClose: DrawerMessage.Closed(),
        content: [
          h.p.class('overlays-instructions').children(instructions),
          Drawer(h, {
            key: 'nested',
            open: model.nested,
            title: '快捷键',
            width: 320,
            trigger: '快捷键',
            onOpen: DrawerMessage.OpenedNested(),
            onClose: DrawerMessage.ClosedNested(),
            content: [h.ul.class('overlays-shortcuts').children(...shortcuts.map((item) => h.li(item)))],
          }),
        ],
        footer: [
          Button(h, { label: '关闭', onPress: DrawerMessage.Closed() }),
          Confirm(h, {
            props: {
              trigger: '重置示例',
              triggerDanger: true,
              title: '确认重置？',
              description: '确认后将关闭抽屉。',
              okText: '重置',
              danger: true,
              action: 'reset',
            },
            onEmit: {
              Confirmed: ({ action }) => DrawerMessage.Confirmed({ action }),
              Cancelled: () => undefined,
            },
          }),
        ],
      }),
      h.output.class('overlays-log').attr('aria-live', 'polite').children(model.log),
    ),
})

const ConfirmMessage = UiSchema.TaggedEnum({ Confirmed: {}, Cancelled: {} })

const ConfirmDemo = Html.component({
  name: 'ConfirmDemo',
  model: Schema.String,
  message: ConfirmMessage,
}).make({
  init: () => '',
  update: { Confirmed: () => '已确认', Cancelled: () => '已取消' },
  view: (h, log) =>
    h.div.class('overlays-demo').children(
      Confirm(h, {
        props: {
          trigger: '打开确认框',
          title: '继续操作？',
          description: '首次操作会失败，请再次确认。',
          okText: '继续',
          action: 'native:retry',
        },
        onEmit: {
          Confirmed: () => ConfirmMessage.Confirmed(),
          Cancelled: () => ConfirmMessage.Cancelled(),
        },
      }),
      h.output.class('overlays-log').attr('aria-live', 'polite').children(log),
    ),
})

export function mount() {
  const app = Layer.mergeAll(
    BrowserHost.mount(DrawerDemo, {}, document.querySelector('#Drawer .effect')!),
    BrowserHost.mount(ConfirmDemo, {}, document.querySelector('#Confirm .effect')!),
  ).pipe(Layer.provide(Actions))
  const fiber = Effect.runFork(Layer.launch(app))
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
