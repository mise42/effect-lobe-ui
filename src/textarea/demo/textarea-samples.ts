import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Button, TextArea } from 'effect-lobe-ui'

const NoteMessage = UiSchema.TaggedEnum({ Edited: { value: Schema.String } })

const TextAreaDemo = Html.component({
  name: 'TextAreaDemo',
  model: Schema.Struct({ note: Schema.String }),
  message: NoteMessage,
}).make({
  init: () => ({ note: '' }),
  update: { Edited: ($, { value }) => $.evolve({ note: value }) },
  view: (h, { note }) =>
    h.div.class('demo-notes').children(
      TextArea(h, {
        element: h.textarea.id('message-note').attr('aria-label', '留言'),
        value: note,
        maxLength: 500,
        autoSize: { minRows: 2, maxRows: 6 },
        placeholder: '输入留言内容',
        onUpdate: ({ value }) => NoteMessage.Edited({ value }),
      }),
      h.div.class('demo-note-actions').children(Button(h, { label: '发送', disabled: !note.trim() })),
      TextArea(h, {
        element: h.textarea.attrs({
          'aria-label': '必填说明',
          'aria-required': 'true',
          'aria-invalid': 'true',
        }),
        value: '',
        rows: 3,
      }),
      TextArea(h, {
        element: h.textarea.attr('aria-label', '禁用示例'),
        value: '不可编辑的留言',
        disabled: true,
      }),
    ),
})

export function mount() {
  const slot = document.querySelector('#TextArea .effect')!
  const fiber = Effect.runFork(Layer.launch(BrowserHost.mount(TextAreaDemo, {}, slot)))
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
