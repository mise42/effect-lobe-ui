import { Effect, Fiber, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { Snippet } from 'effect-lobe-ui'
import { samples } from './samples'

const fibers = Object.entries(samples).map(([name, props]) => {
  const sample = Html.component({ name, model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: () => ({}),
    view: (h) => Snippet(h, props),
  })
  return Effect.runFork(
    Layer.launch(BrowserHost.mount(sample, {}, document.querySelector(`#${name} .effect`)!)),
  )
})
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(() => Effect.runPromise(Fiber.interruptAll(fibers)))
}
