import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Button, Markdown } from 'effect-lobe-ui'

const Preview = Html.component({
  name: 'MarkdownPreview',
  props: Schema.Struct({ text: Schema.String }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: () => ({}),
  view: (h) => Markdown(h, { children: h.props.text }),
})

const chunks = [
  '阅读',
  ' [指南](/gu',
  'ide)\n\n```ts\nconst a = "<b>"',
  '\n  // **text**\n```\n\n**完成**',
  '\n\n[无效](javascript:alert(1)) ![图片](data:text/plain,abc) <b>原文</b> :Note[提示]',
]
const Message = UiSchema.TaggedEnum({ Show: { count: Schema.Number } })
const Stream = Html.component({
  name: 'MarkdownStream',
  model: Schema.Struct({ count: Schema.Number }),
  message: Message,
}).make({
  init: () => ({ count: 0 }),
  update: { Show: ($, { count }) => $.evolve({ count }) },
  view: (h, { count }) =>
    h.div.children(
      Button(h, {
        label: count === chunks.length ? '重置' : `追加片段 ${count + 1} / ${chunks.length}`,
        onPress: Message.Show({ count: (count + 1) % (chunks.length + 1) }),
      }),
      Markdown(h, {
        children: chunks.slice(0, count).join(''),
        animated: true,
        variant: 'chat',
        fontSize: 15,
        views: { Strong: (h, _, content) => h.strong.class('emphasis').children(content) },
      }),
    ),
})

export function mount(text: string) {
  const app = Layer.mergeAll(
    BrowserHost.mount(Preview, { text }, document.querySelector('.effect')!),
    BrowserHost.mount(Stream, {}, document.querySelector('#stream')!),
  )
  const fiber = Effect.runFork(Layer.launch(app))
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount(text))
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
