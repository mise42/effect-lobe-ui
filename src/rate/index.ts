import { Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { classes as c } from '../../lib/styles/rate'

export type RateCharacterPart = 'empty' | 'fill'
export type RateCharacterInfo = { readonly index: number; readonly part: RateCharacterPart }

const Props = Schema.Struct({
  value: Schema.optional(Schema.Number),
  defaultValue: Schema.optional(Schema.Number),
  allowHalf: Schema.optional(Schema.Boolean),
  count: Schema.optional(Schema.Number),
  disabled: Schema.optional(Schema.Boolean),
  readOnly: Schema.optional(Schema.Boolean),
})
export type RateProps<Msg> = typeof Props.Type & {
  readonly key?: string
  readonly ariaLabel?: string
  readonly className?: string
  readonly label?: View.Input<Msg>
  readonly character?: View.Input<Msg> | ((info: RateCharacterInfo) => View.Input<Msg>)
  readonly size?: number
  readonly gap?: number
  readonly color?: string
  readonly showValue?: boolean
  readonly reviewCount?: number
  readonly onChange?: (value: number) => NoInfer<Msg>
}

const Message = UiSchema.TaggedEnum({
  Hover: { value: Schema.NullOr(Schema.Number) },
  Pick: { value: Schema.Number },
})
const Events = UiSchema.TaggedEnum({ Changed: { value: Schema.Number } })
const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))
const reviews = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

// Lobe uses discrete hit targets and one focusable slider, without a draggable range input.
const Rating = Html.component({
  name: 'Rate',
  props: Props,
  model: Schema.Struct({ value: Schema.Number, hover: Schema.NullOr(Schema.Number) }),
  message: Message,
  events: Events,
}).make({
  init: ({ props }) => ({ value: props.value ?? props.defaultValue ?? 0, hover: null }),
  update: {
    Hover: ($, { value }) => $.evolve({ hover: value }),
    Pick: ($, { value }) => {
      const next = $.evolve({ value })
      return value === ($.props.value ?? $.model.value) ? next : next.emit(Events.Changed({ value }))
    },
  },
  parts: (p, model) => {
    const { count = 5, allowHalf, disabled, readOnly } = p.props
    const interactive = !disabled && !readOnly
    const step = allowHalf ? 0.5 : 1
    const value = p.props.value ?? model.value
    const shown = clamp(value, count)
    const text = `${Math.round(shown * 100) / 100} out of ${count}`
    const root = p.part('div', (b, ariaLabel?: string) => {
      if (readOnly) return b.attrs({ role: 'img', 'aria-label': ariaLabel ?? text })
      return b
        .attrs({
          'aria-label': ariaLabel,
          role: 'slider',
          tabindex: disabled ? '-1' : '0',
          'aria-disabled': disabled ? 'true' : undefined,
          'aria-valuemin': '0',
          'aria-valuemax': String(count),
          'aria-valuenow': String(value),
          'aria-valuetext': text,
        })
        .on('pointerleave', Message.Hover({ value: null }))
        .on(
          'keydown',
          ({ key }) => {
            if (disabled) return
            let next: number
            switch (key) {
              case 'ArrowRight':
              case 'ArrowUp':
                next = value + step
                break
              case 'ArrowLeft':
              case 'ArrowDown':
                next = value - step
                break
              case 'Home':
                next = 0
                break
              case 'End':
                next = count
                break
              default:
                return
            }
            return Message.Pick({ value: clamp(Math.round(next / step) * step, count) })
          },
          { preventDefault: true },
        )
    })
    const target = p.part('span', (b, value: number) =>
      b
        .attrs({
          'data-value': String(value),
          'data-half': allowHalf && Number.isInteger(value) ? 'end' : 'start',
        })
        .on('pointerenter', Message.Hover({ value }))
        .on('click', Message.Pick({ value })),
    )
    return { root, target, interactive, shown, display: interactive ? (model.hover ?? shown) : shown }
  },
})

/** Omit value to keep the selection locally. Hover previews only the glyphs. */
export function Rate<Msg>(h: Html.H<Msg>, options: RateProps<Msg>) {
  const {
    key,
    value,
    defaultValue,
    count = 5,
    allowHalf,
    disabled,
    readOnly,
    onChange,
    label,
    showValue,
    reviewCount,
    size,
    color,
    gap,
    character,
  } = options
  const field = label != null || showValue || reviewCount != null
  const outer = `lobe-rate ${options.className ?? ''}`
  const style = [
    size != null && `--lobe-rate-size:${size}px`,
    color && `--lobe-rate-color:${color}`,
    gap != null && `gap:${gap}px`,
  ]
    .filter(Boolean)
    .join(';')
  const glyph = (index: number, part: RateCharacterPart) =>
    typeof character === 'function'
      ? character({ index, part })
      : (character ??
        h.svg
          .attrs({
            width: '1em',
            height: '1em',
            viewBox: '0 0 24 24',
            fill: 'currentColor',
            stroke: 'currentColor',
            'stroke-width': '2',
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          })
          .children(
            h.path.attr(
              'd',
              'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z',
            ),
          ))
  return Rating(h, {
    key,
    props: { value, defaultValue, count, allowHalf, disabled, readOnly },
    onEmit: onChange && { Changed: ({ value }) => onChange(value) },
    view: ({ root, target, interactive, shown, display }) => {
      const stars = root(h.div, options.ariaLabel)
        .class(`${field ? 'lobe-rate__stars' : outer} ${c.root}`)
        .attrs({ style, 'data-allow-half': !field && allowHalf ? '' : undefined })
        .children(
          Array.from({ length: count }, (_, index) =>
            h.span
              .class(interactive ? c.interactive : c.star)
              .attrs({ 'aria-hidden': 'true', 'data-index': String(index) })
              .children(
                h.span.class(c.empty).children(glyph(index, 'empty')),
                h.span
                  .class(c.fill)
                  .attr('style', `width:${clamp(display - index, 1) * 100}%`)
                  .children(h.span.class(c.icon).children(glyph(index, 'fill'))),
                interactive && allowHalf && target(h.span.class(c.half), index + 0.5),
                interactive && target(h.span.class(allowHalf ? c.half : c.full), index + 1),
              ),
          ),
        )
      if (!field) return stars
      return h.div
        .class(`${c.field} ${options.className ?? ''}`)
        .attrs({ 'data-allow-half': allowHalf ? '' : undefined })
        .children(
          label != null && h.span.class(c.label).children(label),
          h.div
            .class(c.row)
            .children(
              stars,
              showValue && h.span.class(c.value).children(shown.toFixed(1)),
              reviewCount != null && h.span.class(c.count).children(`${reviews.format(reviewCount)} reviews`),
            ),
        )
    },
  })
}
