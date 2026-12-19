import type { View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { NumberField as KitNumberField, type NumberFieldFormat } from 'effect/ui/kit'
import { classes } from '../../lib/styles/input-number'

export type InputNumberFormat = NumberFieldFormat
export type InputNumberSize = 'small' | 'middle' | 'large'
export type InputNumberVariant = 'outlined' | 'filled' | 'borderless'

type InputElement<Msg> = Html.VoidElement<
  Msg,
  never,
  Html.EventsOf<'input'>,
  HTMLInputElement,
  'input'
>

const controlIconSize: Record<InputNumberSize, number> = {
  small: 10,
  middle: 12,
  large: 13,
}

// Lucide 1.94 ChevronUp and ChevronDown paths, matching Lobe 6.31 InputNumber.
const chevronPaths = {
  up: 'm18 15-6-6-6 6',
  down: 'm6 9 6 6 6-6',
} as const

function Chevron<Msg>(h: Html.H<Msg>, direction: 'up' | 'down', size: number) {
  return h.span
    .class('lobe-input-number__icon')
    .attr('aria-hidden', 'true')
    .children(
      h.svg
        .attrs({
          width: String(size),
          height: String(size),
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '2',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'aria-hidden': 'true',
        })
        .children(h.path.attr('d', chevronPaths[direction])),
    )
}

/**
 * Lobe 6.31 `InputNumber` backed by `effect/ui/kit` `NumberField`: controlled `number | null`
 * value, optional range bounds, decimal stepping, formatting / `precision`, keyboard and pointer
 * stepping, optional wheel scrub (`changeOnWheel`), and prefix / suffix slots.
 *
 * Give sibling instances in one view distinct `key`s so each keeps its own typing buffer.
 */
export function InputNumber<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly value: number | null
    readonly onChange?: (value: number | null) => NoInfer<Msg> | undefined
    readonly onCommit?: (value: number | null) => NoInfer<Msg> | undefined
    readonly onPressEnter?: () => NoInfer<Msg> | undefined
    /** Custom `<input>` builder, e.g. `field.control(h.input)` from `Kit.Field`. */
    readonly element?: InputElement<Msg>
    readonly id?: string
    /** Accessible name when no `<label for>` or `Kit.Field` names the input. */
    readonly label?: string
    readonly placeholder?: string
    readonly min?: number
    readonly max?: number
    readonly step?: number | 'any'
    readonly smallStep?: number
    readonly largeStep?: number
    readonly snapOnStep?: boolean
    readonly allowOutOfRange?: boolean
    /** Steps the focused input on mouse wheel, matching Lobe `changeOnWheel`. */
    readonly changeOnWheel?: boolean
    readonly precision?: number
    readonly format?: InputNumberFormat
    readonly locale?: string | ReadonlyArray<string>
    /** Show increment / decrement buttons. Defaults to `true`. */
    readonly controls?: boolean
    readonly size?: InputNumberSize
    /** Defaults to `outlined` in light theme and `filled` in dark theme. */
    readonly variant?: InputNumberVariant
    readonly shadow?: boolean
    readonly prefix?: View.Input<Msg>
    readonly suffix?: View.Input<Msg>
    readonly disabled?: boolean
    readonly readOnly?: boolean
    readonly required?: boolean
    readonly invalid?: boolean
    readonly name?: string
    readonly form?: string
    readonly incrementLabel?: string
    readonly decrementLabel?: string
  },
) {
  const {
    controls = true,
    onChange,
    onCommit,
    onPressEnter,
    precision,
    shadow = false,
    size = 'middle',
  } = options

  const mergedFormat: InputNumberFormat | undefined =
    precision === undefined
      ? options.format
      : {
          ...options.format,
          minimumFractionDigits: precision,
          maximumFractionDigits: precision,
        }

  const rootClass = classes.root[options.variant ?? 'outlined'][size][shadow ? 'shadow' : 'plain']
  const iconSize = controlIconSize[size]
  const ariaLabel =
    options.label ??
    (options.id === undefined && options.element === undefined ? options.placeholder : undefined)

  return KitNumberField(h, {
    key: options.key,
    props: {
      value: options.value,
      min: options.min,
      max: options.max,
      step: options.step,
      smallStep: options.smallStep,
      largeStep: options.largeStep,
      snapOnStep: options.snapOnStep,
      allowOutOfRange: options.allowOutOfRange,
      allowWheelScrub: options.changeOnWheel,
      format: mergedFormat,
      locale: options.locale,
      disabled: options.disabled,
      readOnly: options.readOnly,
      required: options.required,
      name: options.name,
      form: options.form,
    },
    onEmit:
      onChange || onCommit
        ? {
            Updated: ({ value }) => onChange?.(value),
            Committed: ({ value }) => onCommit?.(value),
          }
        : undefined,
    view: (field) => {
      let input = (options.element ?? h.input).class(classes.input)
      if (options.id !== undefined) input = input.attr('id', options.id)
      if (options.placeholder !== undefined) input = input.attr('placeholder', options.placeholder)
      if (ariaLabel !== undefined) input = input.attr('aria-label', ariaLabel)
      if (options.invalid === true) {
        input = input.attrs({ 'aria-invalid': 'true', 'data-invalid': '' })
      }
      if (onPressEnter && !options.disabled) {
        input = input.on('keydown', ({ composing, key }) =>
          !composing && key === 'Enter' ? onPressEnter() : undefined,
        )
      }

      let increment = h.button.class(classes.increment[size])
      if (options.incrementLabel !== undefined) {
        increment = increment.attr('aria-label', options.incrementLabel)
      }
      let decrement = h.button.class(classes.decrement[size])
      if (options.decrementLabel !== undefined) {
        decrement = decrement.attr('aria-label', options.decrementLabel)
      }

      return field
        .root(
          h.div.class(rootClass).attrs({
            'data-variant': options.variant,
            'data-size': size,
            'data-shadow': shadow ? '' : undefined,
          }),
        )
        .children(
          options.prefix === undefined
            ? null
            : h.span.class(classes.prefix).children(options.prefix),
          field.input(input),
          options.suffix === undefined
            ? null
            : h.span.class(classes.suffix).children(options.suffix),
          controls
            ? h.div
                .class(classes.controls[size])
                .children(
                  field.increment({ element: increment }).children(Chevron(h, 'up', iconSize)),
                  field.decrement({ element: decrement }).children(Chevron(h, 'down', iconSize)),
                )
            : null,
        )
    },
  })
}
