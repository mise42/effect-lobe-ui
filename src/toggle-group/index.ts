import type { View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { ToggleGroup as KitToggleGroup } from 'effect/ui/kit'
import { classes } from '../../lib/styles/toggle-group'

export type ToggleGroupOption<Msg> = {
  readonly value: string
  readonly label?: View.Input<Msg>
  readonly icon?: View.Input<Msg>
  readonly title?: string
  readonly disabled?: boolean
  readonly className?: string
}

type Parts = Partial<Record<'root' | 'item' | 'itemIcon' | 'itemLabel', string>>

export type ToggleGroupProps<Msg> = {
  readonly key?: string
  readonly ariaLabel?: string
  readonly options: ReadonlyArray<string | ToggleGroupOption<Msg>>
  readonly disabled?: boolean
  readonly size?: 'middle' | 'small'
  readonly variant?: 'outlined' | 'borderless' | 'segmented'
  readonly className?: string
  readonly classNames?: Parts
  readonly style?: string
  readonly styles?: Parts
} & (
  | {
      readonly multiple?: false
      readonly value?: string
      readonly onChange?: (value: string) => NoInfer<Msg>
    }
  | {
      readonly multiple: true
      readonly value: ReadonlyArray<string>
      readonly onChange?: (value: ReadonlyArray<string>) => NoInfer<Msg>
    }
)

const join = (...names: Array<string | undefined>) => names.filter(Boolean).join(' ')

/** Controlled: initialize the parent model with the desired default. Single selection cannot be cleared. */
export function ToggleGroup<Msg>(h: Html.H<Msg>, props: ToggleGroupProps<Msg>) {
  const { size = 'middle', variant = props.multiple ? 'segmented' : 'outlined', classNames, styles } = props
  const options = props.options.map((option): ToggleGroupOption<Msg> =>
    typeof option === 'string' ? { value: option, label: option } : option,
  )
  return KitToggleGroup(h, {
    key: props.key,
    props: {
      items: options.map(({ value, disabled }) => ({ value, disabled })),
      value: props.multiple ? props.value : props.value === undefined ? [] : [props.value],
      multiple: props.multiple,
      disabled: props.disabled,
    },
    onEmit: ({ value }) => {
      if (props.multiple) return props.onChange?.(value)
      if (value[0] !== undefined) return props.onChange?.(value[0])
    },
    view: (group) =>
      group
        .root(
          h.div.class(join(classes[variant].root, classNames?.root, props.className)).attrs({
            'aria-label': props.ariaLabel,
            'data-variant': variant,
            'data-size': size,
            style: [props.style, styles?.root].filter(Boolean).join(';') || undefined,
          }),
        )
        .children(
          options.map(({ value, title, label, icon, className }) =>
            group
              .item({
                value,
                element: h.button.class(join(classes[variant][size], classNames?.item, className)),
              })
              .attrs({ title, 'aria-label': typeof label === 'string' ? label : title, style: styles?.item })
              .children(
                icon != null &&
                  h.span
                    .class(join(classes.icon, classNames?.itemIcon))
                    .attrs({ style: styles?.itemIcon })
                    .children(icon),
                label != null &&
                  h.span
                    .class(join(classes.label, classNames?.itemLabel))
                    .attrs({ style: styles?.itemLabel })
                    .children(label),
              ),
          ),
        ),
  })
}
