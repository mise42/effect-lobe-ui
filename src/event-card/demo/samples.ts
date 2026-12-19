import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { EventCard } from 'effect-lobe-ui'
import type { Sample } from './main'

const message = UiSchema.TaggedEnum({ Pressed: {} })
export function mount(samples: Sample[]) {
  const fibers = samples.map((sample, i) => {
    const Demo = Html.component({
      name: 'EventCardSample',
      model: Schema.Struct({ attendees: Schema.Number }),
      message,
    }).make({
      init: () => ({ attendees: sample.attendees }),
      update: { Pressed: ($) => $.evolve({ attendees: $.model.attendees + 1 }) },
      view: (h, { attendees }) =>
        EventCard(h, {
          ...sample,
          attendees,
          onAction: i === 2 ? undefined : message.Pressed(),
          tagRender: i === 1 ? (tag, index) => h.em(`${index + 1}. ${tag}`) : undefined,
          actionRender:
            i === 1 ? ({ label, onClick }) => h.button.on('click', onClick).children(label) : undefined,
        }),
    })
    return Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, document.querySelectorAll('.effect')[i])))
  })
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount(samples))
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interruptAll(fibers)))
  }
}
