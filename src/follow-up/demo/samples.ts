import { Effect, Fiber, Layer, Schema } from 'effect'
import { BrowserHost, Html } from 'effect/ui/html'
import { FollowUp } from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'
import type { Sample } from './main'

export function mount(samples: Sample[]) {
  const fibers = samples.map(({ title, items, rich }, i) => {
    const Demo = Html.component({
      name: 'FollowUpSample',
      model: Schema.String,
      message: Schema.String,
    }).make({
      init: () => '',
      update: (_, message) => message,
      view: (h, log) =>
        h.div(
          FollowUp<string>(h, {
            title,
            items: rich ? [...items, { label: h.strong('Details') }] : items,
            onFollowUp: (message, item, index) => `${index} · ${item.key ?? '–'} · ${message}`,
          }),
          FollowUp(h, { title: 'Empty', items: [] }),
          h.output(log),
        ),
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
