import { DateTime, Schema } from 'effect'
import { type Component, UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'
import {
  type Calendar,
  DatePicker as KitDatePicker,
  DatePickerProps,
  Popover,
  RangeCalendar,
} from 'effect/ui/kit'

function calendarIcon<M>(h: Html.Tags<M>) {
  return h.svg
    .attrs({
      width: '14',
      height: '14',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    })
    .children(
      h.path.attr('d', 'M8 2v3M16 2v3').children(),
      h.rect.attrs({ x: '3', y: '3', width: '18', height: '18', rx: '2' }).children(),
      h.path.attr('d', 'M3 9h18').children(),
    )
}

type DisabledDate = (date: DateTime.Utc) => boolean

function calendarGrid<M>(
  h: Html.Tags<M>,
  picker: Component.Headless.Parts<typeof Calendar>,
  options: {
    initial?: DateTime.Utc
    locale?: string
    previousMonthLabel?: string
    nextMonthLabel?: string
    disabledDate?: DisabledDate
  },
) {
  const month = picker.months[0]
  const { initial, locale, previousMonthLabel, nextMonthLabel, disabledDate } = options
  const digits = locale && new Intl.NumberFormat(locale)
  return picker.root(h.div).children(
    h.div
      .class('lobe-date-header')
      .children(
        picker.previous(h.button.attr('aria-label', previousMonthLabel ?? 'Previous month')).children('‹'),
        month.heading(h.h2).children(month.title),
        picker.next(h.button.attr('aria-label', nextMonthLabel ?? 'Next month')).children('›'),
      ),
    month.grid(h.table).children(
      h.thead(
        h.tr(
          ...picker.weekdays.map((day, index) =>
            picker.weekday({ element: h.th, index }).children(locale ? day.short : day.short.slice(0, 2)),
          ),
        ),
      ),
      h.tbody(
        ...month.weeks.map((week) =>
          h.tr(
            ...week.map((date) => {
              const focus = initial && DateTime.formatIsoDateUtc(date) === DateTime.formatIsoDateUtc(initial)
              const element = focus ? h.button.attr('autofocus', '') : h.button
              const day = DateTime.getPartUtc(date, 'day')
              return month
                .cell({ element: h.td, date })
                .children(
                  month
                    .day({ element, date, unavailable: disabledDate?.(date) })
                    .children(digits ? digits.format(day) : String(day)),
                )
            }),
          ),
        ),
      ),
    ),
  )
}

const DateValue = Schema.NullOr(Schema.DateTimeUtc)
const Changes = UiSchema.TaggedEnum({ Picked: { date: DateValue } })
const Navigation = { Open: {}, Close: {}, Browse: { month: Schema.DateTimeUtc } }
const PickerModel = Schema.Struct({ open: Schema.Boolean, month: Schema.DateTimeUtc })
const Message = UiSchema.TaggedEnum({ Picked: { date: DateValue }, ...Navigation })

export const DatePicker = Html.component({
  name: 'LobeDatePicker',
  props: Schema.Struct({
    value: DateValue,
    today: Schema.DateTimeUtc,
    label: Schema.String,
    locale: Schema.optional(Schema.String),
    firstDayOfWeek: DatePickerProps.fields.firstDayOfWeek,
    triggerLabel: Schema.optional(Schema.String),
    previousMonthLabel: Schema.optional(Schema.String),
    nextMonthLabel: Schema.optional(Schema.String),
    disabled: Schema.optional(Schema.Boolean),
    minDate: Schema.optional(Schema.DateTimeUtc),
    maxDate: Schema.optional(Schema.DateTimeUtc),
    disabledDate: Schema.optional(Schema.declare((v): v is DisabledDate => typeof v === 'function')),
  }),
  model: PickerModel,
  message: Message,
  events: Changes,
}).make({
  init: ({ props }) => ({ open: false, month: props.value ?? props.today }),
  onPropsChange: (next, prev) => (next.disabled && !prev.disabled ? Message.Close() : undefined),
  update: {
    Picked: ($, { date }) => $.emit(Changes.Picked({ date })),
    Open: ($) => $.evolve({ open: true, month: $.props.value ?? $.props.today }),
    Close: ($) => $.evolve({ open: false }),
    Browse: ($, { month }) => $.evolve({ month }),
  },
  view: (h, model) => {
    const { value, today, disabled, minDate, maxDate, firstDayOfWeek, locale, disabledDate } = h.props
    const start = minDate ? DateTime.max(model.month, minDate) : model.month
    return KitDatePicker(h, {
      props: {
        open: model.open,
        month: maxDate ? DateTime.min(start, maxDate) : start,
        value,
        today,
        disabled,
        min: minDate,
        max: maxDate,
        firstDayOfWeek,
        locale: locale ?? 'en-CA',
        sideOffset: 10,
      },
      onEmit: {
        // Typed commits bypass the calendar's unavailable day buttons.
        Picked: ({ date }) => (date && disabledDate?.(date) ? undefined : Message.Picked({ date })),
        RequestedOpen: () => Message.Open(),
        RequestedClose: () => Message.Close(),
        RequestedMonth: ({ month }) => Message.Browse({ month }),
      },
      view: (picker) =>
        h.div
          .class('lobe-date')
          .children(
            picker.input(
              h.input
                .attrs({ 'aria-label': h.props.label, placeholder: h.props.label, size: '12' })
                .on('click', Message.Open()),
            ),
            picker
              .trigger(
                h.button
                  .class('lobe-date-trigger')
                  .attr('aria-label', h.props.triggerLabel ?? `Choose ${h.props.label}`),
              )
              .children(calendarIcon(h)),
            picker
              .positioner(h.div.class('lobe-date-positioner'))
              .children(
                picker
                  .popup(h.div.class('lobe-date-popup').attr('aria-label', h.props.label))
                  .children(calendarGrid(h, picker, h.props)),
              ),
          ),
    })
  },
})

export const RangeValue = Schema.NullOr(Schema.Struct({ start: Schema.DateTimeUtc, end: Schema.DateTimeUtc }))
const RangeChanges = UiSchema.TaggedEnum({ Picked: { range: RangeValue } })
const RangeMessage = UiSchema.TaggedEnum({ Picked: { range: RangeValue }, ...Navigation })

export const DateRangePicker = Html.component({
  name: 'LobeDateRangePicker',
  props: Schema.Struct({ value: RangeValue, today: Schema.DateTimeUtc, label: Schema.String }),
  model: PickerModel,
  message: RangeMessage,
  events: RangeChanges,
}).make({
  init: ({ props }) => ({ open: false, month: props.value?.start ?? props.today }),
  update: {
    Picked: ($, { range }) => $.evolve({ open: false }).emit(RangeChanges.Picked({ range })),
    Open: ($) => $.evolve({ open: true, month: $.props.value?.start ?? $.props.today }),
    Close: ($) => $.evolve({ open: false }),
    Browse: ($, { month }) => $.evolve({ month }),
  },
  view: (h, model) => {
    const { value, label, today } = h.props
    const text = value
      ? `${DateTime.formatIsoDateUtc(value.start)} → ${DateTime.formatIsoDateUtc(value.end)}`
      : 'Start date → End date'
    return Popover(h, {
      props: { open: model.open, sideOffset: 10 },
      onEmit: {
        RequestedOpen: () => RangeMessage.Open(),
        RequestedClose: () => RangeMessage.Close(),
        Settled: () => undefined,
      },
      view: (popover) =>
        h.div.class('lobe-date').children(
          popover
            .trigger({
              element: h.button.class('lobe-range-trigger').attr('aria-label', `${label}: ${text}`),
            })
            .children(text, calendarIcon(h)),
          popover.portal(h.div)?.children(
            popover.positioner(h.div.class('lobe-date-positioner')).children(
              popover
                .popup(h.div.class('lobe-date-popup lobe-range-popup').attr('aria-label', label))
                .children(
                  RangeCalendar(h, {
                    props: { value, today, month: model.month, locale: 'en-CA' },
                    onEmit: {
                      Picked: ({ start, end }) => RangeMessage.Picked({ range: { start, end } }),
                      RequestedMonth: ({ month }) => RangeMessage.Browse({ month }),
                    },
                    view: (calendar) => calendarGrid(h, calendar, { initial: value?.start ?? today }),
                  }),
                  h.button
                    .class('lobe-range-clear')
                    .attr('type', 'button')
                    .on('click', RangeMessage.Picked({ range: null }))
                    .children('Clear range'),
                ),
            ),
          ),
        ),
    })
  },
})
