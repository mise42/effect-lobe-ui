import { Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Toggle } from 'effect/ui/kit'
import { classes } from '../../lib/styles/chip-select'
import { Icon } from '../actions/index'

const text = Schema.optional(Schema.String)
const option = Schema.Struct({ value: Schema.String, label: text, disabled: Schema.optional(Schema.Boolean) })
const parts = Schema.Struct({ root: text, label: text, chips: text, chip: text })
const texts = Schema.Struct({ selected: text })
const values = Schema.Array(Schema.String)
const props = Schema.Struct({
  options: Schema.Array(Schema.Union([Schema.String, option])),
  value: Schema.optional(values),
  defaultValue: Schema.optional(values),
  disabled: Schema.optional(Schema.Boolean),
  label: text,
  showCount: Schema.optional(Schema.Boolean),
  texts: Schema.optional(texts),
  className: text,
  classNames: Schema.optional(parts),
  style: text,
  styles: Schema.optional(parts),
})
export type ChipSelectOption = typeof option.Type
export type ChipSelectProps = typeof props.Type
export type ChipSelectClassNames = typeof parts.Type
export type ChipSelectStyles = typeof parts.Type
export type ChipSelectTexts = typeof texts.Type

const message = UiSchema.TaggedEnum({ Toggle: { value: Schema.String } })
const events = UiSchema.TaggedEnum({ Changed: { value: values } })
const normalize = (item: string | ChipSelectOption): ChipSelectOption =>
  typeof item === 'string' ? { value: item } : item

/** Each chip is a separate Tab stop. Supply value to control selection; Changed reports the next array. */
export const ChipSelect = Html.component({
  name: 'ChipSelect',
  props,
  model: Schema.Struct({ value: values }),
  message,
  events,
}).make({
  init: ({ props }) => ({ value: props.value ?? props.defaultValue ?? [] }),
  update: {
    Toggle: ($, { value }) => {
      const selected = $.props.value ?? $.model.value
      // Like Lobe, addition follows option order; removal preserves the remaining input order.
      const next = selected.includes(value)
        ? selected.filter((v) => v !== value)
        : $.props.options.map((o) => normalize(o).value).filter((v) => v === value || selected.includes(v))
      return $.evolve({ value: next }).emit(events.Changed({ value: next }))
    },
  },
  view: (h, model) => {
    const { label, value = model.value, showCount = true, texts, classNames, styles, disabled } = h.props
    const id = h.id('chips')
    const count =
      showCount && value.length > 0
        ? (texts?.selected ?? '{count} selected').replace('{count}', String(value.length))
        : ''
    return h.div
      .class(Html.classNames(classes.root, h.props.className, classNames?.root))
      .attr('style', [h.props.style, styles?.root].filter(Boolean).join(';') || undefined)
      .children(
        (label !== undefined || count !== '') &&
          h.div
            .key('head')
            .class(classes.head)
            .children(
              label === undefined
                ? h.span.children()
                : h.label
                    .class(Html.classNames(classes.label, classNames?.label))
                    .attrs({ for: id, style: styles?.label })
                    .children(label),
              count !== '' && h.span.children(h.span.class(classes.count).children(count)),
            ),
        h.div
          .key('chips')
          .class(Html.classNames(classes.chips, classNames?.chips))
          .attrs({ id, role: 'group', 'aria-label': label, style: styles?.chips })
          .children(
            h.props.options.map(normalize).map((item) => {
              const pressed = value.includes(item.value)
              return Toggle(h, {
                props: { pressed, disabled: disabled || item.disabled },
                onToggle: () => message.Toggle({ value: item.value }),
              })
                .key(item.value)
                .class(Html.classNames(pressed ? classes.checked : classes.chip, classNames?.chip))
                .attrs({ 'data-checked': pressed ? '' : undefined, style: styles?.chip })
                .children(
                  pressed &&
                    Icon(h, {
                      icon: [['path', { d: 'M20 6 9 17l-5-5' }]],
                      size: { size: 12, strokeWidth: 2.75 },
                      className: classes.check,
                    }),
                  item.label ?? item.value,
                )
            }),
          ),
      )
  },
})
