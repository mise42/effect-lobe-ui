import { Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Menu, RadioGroup } from 'effect/ui/kit'
import { classes } from '../../lib/styles/button-group'
import { ActionIcon, type IconNode } from '../actions/index'

const option = Schema.Struct({
  value: Schema.String,
  label: Schema.optional(Schema.String),
  disabled: Schema.optional(Schema.Boolean),
})
export type ButtonGroupOption = typeof option.Type
const pick = UiSchema.TaggedEnum({ Picked: { value: Schema.String } })

/** A controlled value takes precedence over the initial defaultValue. */
export const ButtonGroup = Html.component({
  name: 'ButtonGroup',
  props: Schema.Struct({
    options: Schema.Array(Schema.Union([Schema.String, option])),
    value: Schema.optional(Schema.String),
    defaultValue: Schema.optional(Schema.String),
    label: Schema.optional(Schema.String),
    disabled: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: pick,
  events: pick,
}).make({
  init: ({ props }) => ({ value: props.defaultValue ?? null }),
  update: {
    Picked: ($, { value }) => {
      if (value === ($.props.value ?? $.model.value)) return $.model
      const event = pick.Picked({ value })
      return $.props.value === undefined ? $.evolve({ value }).emit(event) : $.emit(event)
    },
  },
  view: (h, model) => {
    const { label, disabled, value = model.value } = h.props
    const items = h.props.options.map((o) => (typeof o === 'string' ? { value: o } : o))
    return h.div.class(classes.field).children(
      label !== undefined && h.div.class(classes.head).children(h.span.class(classes.label).children(label)),
      RadioGroup(h, {
        props: { items, value, disabled },
        onEmit: { Picked: ({ value }) => pick.Picked({ value }) },
        view: (group) =>
          group
            .root(h.div.class(classes.group))
            .attr('aria-label', label)
            .children(
              ...items.map((item) =>
                group
                  .radio({
                    value: item.value,
                    element: h.button
                      .class(value === item.value ? classes.checked : classes.item)
                      .attr('data-value', item.value),
                  })
                  .children(item.label ?? item.value),
              ),
            ),
      }),
    )
  },
})

export type ActionIconGroupItemType = {
  readonly key: string
  readonly label: string
  readonly icon: IconNode
  readonly disabled?: boolean
  readonly loading?: boolean
  readonly danger?: boolean
}

const more: IconNode = [6, 12, 18].map((cx) => ['circle', { cx, cy: 12, r: 1 }])
const loader: IconNode = [['path', { d: 'M21 12a9 9 0 1 1-6.219-8.56' }]]

/** The overflow menu shares the group's action keys. Its owner controls open state. */
export function ActionIconGroup<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly items?: readonly ActionIconGroupItemType[]
    readonly size?: 'small' | 'middle' | 'large'
    readonly variant?: 'filled' | 'outlined' | 'borderless'
    readonly horizontal?: boolean
    readonly disabled?: boolean
    readonly glass?: boolean
    readonly shadow?: boolean
    readonly onActionClick: (key: string) => NoInfer<Msg>
    readonly menu?: {
      readonly label: string
      readonly items: readonly Pick<ActionIconGroupItemType, 'key' | 'label' | 'disabled'>[]
      readonly open: boolean
      readonly onOpenChange: (open: boolean) => NoInfer<Msg>
    }
  },
) {
  const { size = 'small', variant = 'filled', disabled, menu, onActionClick } = options
  return h.div
    .class(
      Html.classNames(
        'el-action-group',
        classes[variant],
        options.glass && classes.glass,
        options.shadow && classes.shadow,
        disabled && classes.disabled,
      ),
    )
    .attrs({ role: 'group', 'data-variant': variant, 'data-horizontal': String(options.horizontal ?? true) })
    .children(
      ...(options.items ?? []).map((item) =>
        ActionIcon(h, {
          icon: item.loading ? loader : item.icon,
          label: item.label,
          title: item.label,
          size,
          disabled: disabled || item.disabled,
          onClick: item.loading ? undefined : onActionClick(item.key),
        })
          .key(item.key)
          .attrs({
            'aria-busy': item.loading ? 'true' : undefined,
            'aria-disabled': item.loading ? 'true' : undefined,
            'data-danger': item.danger ? '' : undefined,
          }),
      ),
      menu &&
        Menu(h, {
          key: options.key,
          props: {
            open: menu.open,
            disabled,
            items: menu.items.map(({ key, label, disabled }) => ({ value: key, label, disabled })),
          },
          onEmit: {
            RequestedOpen: () => menu.onOpenChange(true),
            RequestedClose: () => menu.onOpenChange(false),
            Picked: ({ value }) => onActionClick(String(value)),
            Highlighted: () => undefined,
            RequestedQuery: () => undefined,
            Settled: () => undefined,
          },
          view: (parts) =>
            h.div
              .class('choice-root')
              .children(
                parts.trigger({ element: ActionIcon(h, { label: menu.label, icon: more, size, disabled }) }),
                parts
                  .positioner(h.div.class('choice-positioner'))
                  .children(
                    parts
                      .popup(h.div.class('choice-popup el-action-menu'))
                      .children(
                        menu.items.map(({ key, label }) =>
                          parts.item({ element: h.div.class('choice-item'), value: key }).children(label),
                        ),
                      ),
                  ),
              ),
        }),
    )
}
