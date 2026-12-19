import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { ColorPicker, ColorSwatches } from 'effect-lobe-ui'
import { initial, presets, row, swatches, triggers } from './samples'

const Message = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
  Completed: { value: Schema.String },
})
const Demo = Html.component({
  name: 'ColorDemo',
  props: Schema.Struct({ name: Schema.String }),
  model: Schema.Struct({ value: Schema.String, last: Schema.String, count: Schema.Number }),
  message: Message,
}).make({
  init: () => ({ value: initial, last: initial, count: 0 }),
  update: {
    Changed: ($, { value }) => $.evolve({ value }),
    Completed: ($, { value }) => $.evolve({ last: value, count: $.model.count + 1 }),
  },
  view: (h, m) => {
    const name = h.props.name
    if (name === 'Alpha')
      return h.div
        .attr('style', row)
        .children(
          ColorPicker(h, {
            props: { value: m.value, alpha: true, showText: true, presets },
            onEmit: {
              Changed: ({ value }) => Message.Changed({ value }),
              Completed: ({ value }) => Message.Completed({ value }),
            },
          }),
          h.output.children(`${m.last} · ${m.count}`),
        )
    if (name === 'ColorPicker' || name === 'Disabled')
      return h.div
        .attr('style', row)
        .children(
          triggers.map((props, i) =>
            ColorPicker(h, { key: `${name}-${i}`, props: { ...props, disabled: name === 'Disabled' } }),
          ),
        )
    return ColorSwatches(h, { key: name, props: swatches[name as keyof typeof swatches] })
  },
})
export function mount() {
  const fibers = Array.from(document.querySelectorAll('.effect'), (slot) =>
    Effect.runFork(Layer.launch(BrowserHost.mount(Demo, { name: slot.parentElement!.id }, slot))),
  )
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interruptAll(fibers)))
  }
}
