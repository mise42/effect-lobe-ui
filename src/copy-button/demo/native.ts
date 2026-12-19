import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { CopyButton } from 'effect-lobe-ui'

const message = UiSchema.TaggedEnum({ Result: { result: Schema.String } })
const sample = Html.component({
  name: 'CopySample',
  model: Schema.Struct({ result: Schema.String }),
  message,
}).make({
  init: () => ({ result: '' }),
  update: { Result: ($, { result }) => $.evolve({ result }) },
  view: (h, { result }) => {
    const content = 'Hello, 世界!'
    const onEmit = {
      Copied: () => message.Result({ result: 'Copied' }),
      Failed: () => message.Result({ result: 'Copy failed' }),
    }
    return h.div
      .class('button-demo')
      .style({ alignItems: 'center' })
      .children(
        content,
        CopyButton(h, { key: 'normal', props: { content }, onEmit }),
        CopyButton(h, { key: 'small', props: { content, size: 'small', disabled: true }, onEmit }),
        h.output.attr('aria-live', 'polite').children(result),
      )
  },
})
const fiber = Effect.runFork(Layer.launch(BrowserHost.mount(sample, {}, document.querySelector('.effect')!)))
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
}
