import { Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Slider } from 'effect-lobe-ui'
import { launch } from '../../../demo/launch'
import type { Sample } from './main'

const Message = UiSchema.TaggedEnum({ Change: { value: Schema.Number }, Complete: { value: Schema.Number } })

export function mount(samples: Record<string, Sample>) {
  const layers = Object.entries(samples).map(([name, sample]) => {
    const Demo = Html.component({
      name: `Slider${name}`,
      model: Schema.Struct({ value: Schema.Number, last: Schema.Number, count: Schema.Number }),
      message: Message,
    }).make({
      init: () => ({ value: sample.value, last: sample.value, count: 0 }),
      update: {
        Change: ($, { value }) => $.evolve({ value }),
        Complete: ($, { value }) => $.evolve({ last: value, count: $.model.count + 1 }),
      },
      view: (h, m) =>
        h.div.children(
          Slider(h, {
            ...sample,
            ariaLabel: name,
            value: m.value,
            onChange: (value) => Message.Change({ value }),
            onChangeComplete: (value) => Message.Complete({ value }),
          }),
          name === 'Step' && h.output.children(`Committed: ${m.last} (${m.count})`),
        ),
    })
    return BrowserHost.mount(Demo, {}, document.querySelector(`#${name} .effect`)!)
  })
  launch(import.meta.hot, layers)
  if (import.meta.hot) import.meta.hot.accept((next) => next?.mount(samples))
}
