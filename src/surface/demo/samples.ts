import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Surface } from 'effect-lobe-ui'
import type { RowName } from './main'

const message = UiSchema.TaggedEnum({ Toggle: {} })
export function mount(names: RowName[]) {
  const fibers = names.map((name) => {
    const row = Html.component({
      name: `Surface-${name}`,
      model: Schema.Struct({ busy: Schema.Boolean }),
      message,
    }).make({
      init: () => ({ busy: false }),
      update: { Toggle: ($) => $.evolve({ busy: !$.model.busy }) },
      view: (h, { busy }) => {
        switch (name) {
          case 'linked':
            return Surface(h, {
              title: 'Overview',
              href: '#overview',
              description: 'Last seven days',
              children: 'Summary',
            })
          case 'refresh':
            return Surface(h, {
              title: 'Activity',
              href: '#activity',
              loading: busy,
              extra: h.button.on('click', message.Toggle()).children(busy ? 'Finish' : 'Refresh'),
              children: h.input.attrs({ 'aria-label': 'Note', placeholder: 'Keep a note' }),
            })
          case 'nested':
            return Surface(h, { padded: true, children: Surface(h, { children: 'Inner frame' }) })
          case 'bleed':
            return Surface(h, {
              title: 'Trend',
              padded: true,
              bleed: true,
              children: 'Values',
              chart: h.div.style({ background: 'var(--lobe-color-fill-secondary)' }).children('Chart'),
            })
          case 'initial':
            return Surface(h, { loading: true })
        }
      },
    })
    return Effect.runFork(
      Layer.launch(BrowserHost.mount(row, {}, document.querySelector(`#${name} .effect`)!)),
    )
  })
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount(names))
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interruptAll(fibers)))
  }
}
