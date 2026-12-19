import { DateTime, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { DateRangePicker, RangeValue } from 'effect-lobe-ui'

const Message = UiSchema.TaggedEnum({ Picked: { range: RangeValue } })

export const RangeDemo = Html.component({
  name: 'RangeDemo',
  model: Schema.Struct({ value: RangeValue }),
  message: Message,
}).make({
  init: () => ({ value: null }),
  update: { Picked: ($, { range }) => $.evolve({ value: range }) },
  view: (h, model) =>
    DateRangePicker(h, {
      props: { value: model.value, today: DateTime.makeUnsafe('2026-06-18'), label: 'Date range' },
      onEmit: { Picked: ({ range }) => Message.Picked({ range }) },
    }),
})
