import type { Html } from 'effect/ui/html'
import { Slider as KitSlider } from 'effect/ui/kit'
import { classes } from '../../lib/styles/slider'

type Part = 'control' | 'track' | 'indicator' | 'thumb'

/** Controlled, single-thumb Lobe Slider. Store onChange in the parent model.
 * Steps count from min; use a whole number of steps to make max reachable.
 * Supply ariaLabel when there is no visible label. */
export function Slider<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly value: number
    readonly min?: number
    readonly max?: number
    readonly step?: number
    readonly largeStep?: number
    readonly disabled?: boolean
    readonly name?: string
    readonly ariaLabel?: string
    readonly label?: string
    readonly unit?: string
    readonly className?: string
    readonly style?: string
    readonly classNames?: Partial<Record<Part, string>>
    readonly styles?: Partial<Record<Part, string>>
    readonly onChange?: (value: number) => NoInfer<Msg>
    readonly onChangeComplete?: (value: number) => NoInfer<Msg>
  },
) {
  const { value, min, max, step, largeStep, disabled, label, unit, className = '', style } = options
  const header = label != null || unit != null
  const part = (name: Part) =>
    h.div
      .class(`lobe-slider__${name} ${classes[name]} ${options.classNames?.[name] ?? ''}`)
      .attrs({ style: options.styles?.[name] })
  return KitSlider(h, {
    key: options.key,
    props: { value, min, max, step, largeStep, disabled },
    onEmit: {
      Moved: ({ value }) => options.onChange?.(value as number),
      Committed: ({ value }) => options.onChangeComplete?.(value as number),
    },
    view: (slider) => {
      const root = slider
        .root(
          h.div
            .class(`effect-slider ${classes.root} ${header ? '' : `lobe-slider ${className}`}`)
            .attrs({ style: header ? undefined : style, 'aria-label': label }),
        )
        .children(
          slider.control(part('control')).children(
            slider.track(part('track')).children(
              slider.indicator(part('indicator')),
              slider.thumb({
                element: part('thumb'),
                input: h.input.attrs({ name: options.name, 'aria-label': options.ariaLabel ?? label }),
              }),
            ),
          ),
        )
      if (!header) return root
      return h.div
        .class(`lobe-slider ${classes.field} ${className}`)
        .attrs({ style })
        .children(
          h.div
            .class(`lobe-slider__header ${classes.header}`)
            .children(
              h.span.class(`lobe-slider__label ${classes.label}`).children(label),
              h.span
                .class(`lobe-slider__value ${classes.value}`)
                .children(String(slider.values[0]), unit != null && ` ${unit}`),
            ),
          root,
        )
    },
  })
}
