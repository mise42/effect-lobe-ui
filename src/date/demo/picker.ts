import { DateTime, Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { DatePicker } from 'effect-lobe-ui'
import 'effect-lobe-ui/style.css'

const today = DateTime.makeUnsafe('2028-02-27')
const date = Schema.NullOr(Schema.DateTimeUtc)
const Message = UiSchema.TaggedEnum({ Picked: { date } })
const Demo = Html.component({
  name: 'DatePickerExample',
  model: Schema.Struct({ value: date, count: Schema.Number }),
  message: Message,
}).make({
  init: () => ({ value: today, count: 0 }),
  update: {
    Picked: ($, { date }) => $.evolve({ value: date, count: $.model.count + 1 }),
  },
  view: (h, { value, count }) => {
    const onEmit = { Picked: Message.Picked }
    return h.div.attr('style', 'display:flex;gap:16px;padding:32px;align-items:center').children(
      DatePicker(h, {
        props: {
          value,
          today,
          label: '日期',
          locale: 'zh-CN',
          firstDayOfWeek: 1,
          triggerLabel: '选择日期',
          previousMonthLabel: '上个月',
          nextMonthLabel: '下个月',
          minDate: DateTime.makeUnsafe('2028-02-27T15:00Z'),
          maxDate: DateTime.makeUnsafe('2028-03-02'),
          disabledDate: (day) => DateTime.formatIsoDateUtc(day) === '2028-02-28',
        },
        onEmit,
      }),
      DatePicker(h, { key: 'default', props: { value, today, label: 'Date' }, onEmit }),
      DatePicker(h, {
        key: 'disabled',
        props: { value, today, label: 'Disabled', disabled: true, locale: 'en-GB' },
        onEmit,
      }),
      h.output(String(count)),
    )
  },
})

Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, document.querySelector('main')!)))
