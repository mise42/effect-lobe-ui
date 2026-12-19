import { Effect, Fiber, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { Citation } from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'
import type { Sample } from './main'

export function mount(samples: Sample[]) {
  const fibers = samples.map(({ text, props }, i) => {
    const Demo = Html.component({ name: 'CitationSample', model: Schema.Null, message: Schema.Never }).make({
      init: () => null,
      update: () => null,
      view: (h) => h.div(text, Citation(h, props)),
    })
    return Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, document.querySelectorAll('.effect')[i])))
  })
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount(samples))
    import.meta.hot.dispose(() =>
      Effect.runPromise(Effect.forEach(fibers, Fiber.interrupt, { discard: true })),
    )
  }
}
