import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { EmojiPicker } from 'effect-lobe-ui'
import { customEmojis } from './samples'

const Message = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
  OpenChanged: { open: Schema.Boolean },
  Deleted: {},
})
const Demo = Html.component({
  name: 'EmojiDemo',
  props: Schema.Struct({ name: Schema.String }),
  model: Schema.Struct({
    value: Schema.String,
    open: Schema.Boolean,
    count: Schema.Number,
    deleted: Schema.Boolean,
  }),
  message: Message,
}).make({
  init: () => ({ value: '🌻', open: false, count: 0, deleted: false }),
  update: {
    Changed: ($, { value }) => $.evolve({ value, count: $.model.count + 1, deleted: false }),
    OpenChanged: ($, { open }) => $.evolve({ open }),
    Deleted: ($) => $.evolve({ deleted: true }),
  },
  view: (h, m) => {
    const controlled = h.props.name === 'Controlled'
    return h.div.style({ display: 'flex', alignItems: 'center', gap: '12px' }).children(
      EmojiPicker(h, {
        props: controlled
          ? {
              value: m.value,
              open: m.open,
              allowDelete: true,
              shape: 'circle',
              locale: 'zh-CN',
              customEmojis,
            }
          : { loading: h.props.name === 'Loading' },
        onEmit: {
          Changed: ({ value }) => Message.Changed({ value }),
          OpenChanged: ({ open }) => Message.OpenChanged({ open }),
          Deleted: () => Message.Deleted(),
        },
      }),
      controlled && h.output.children(`${m.count}${m.deleted ? ' · Deleted' : ''}`),
    )
  },
})
export function mount() {
  const fibers = Array.from(document.querySelectorAll('.effect'), (slot) =>
    Effect.runFork(Layer.launch(BrowserHost.mount(Demo, { name: slot.parentElement!.id }, slot))),
  )
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interruptAll(fibers)))
  }
}
