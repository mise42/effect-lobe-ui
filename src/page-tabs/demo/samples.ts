import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { PageTabs } from 'effect-lobe-ui'
import * as data from './data'
import type { RowName } from './main'

const message = UiSchema.TaggedEnum({ Picked: { value: Schema.String } })
export function mount(names: RowName[]) {
  const fibers = names.map((name) => {
    const tabs = data[name]
    const row = Html.component({
      name: `Pages-${name}`,
      model: Schema.Struct({ value: Schema.String }),
      message,
    }).make({
      init: () => ({ value: tabs[0].value }),
      update: { Picked: ($, { value }) => $.evolve({ value }) },
      view: (h, { value }) =>
        PageTabs(h, { label: name, tabs, value, onChange: (value) => message.Picked({ value }) }),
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
