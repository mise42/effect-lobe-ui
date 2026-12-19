import { Effect, Fiber, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { Agenda } from 'effect-lobe-ui'
import type { Sample } from './main'

export function mount(samples: Sample[]) {
  const fibers = samples.map((sample, i) => {
    const Demo = Html.component({
      name: 'AgendaSample',
      model: Schema.Struct({}),
      message: Schema.Never,
    }).make({
      init: () => ({}),
      update: () => ({}),
      view: (h) => Agenda(h, sample),
    })
    return Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, document.querySelectorAll('.effect')[i])))
  })
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount(samples))
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interruptAll(fibers)))
  }
}
