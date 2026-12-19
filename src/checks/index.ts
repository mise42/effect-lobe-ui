import type { View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import {
  Checkbox as KitCheckbox,
  CheckboxGroup as KitCheckboxGroup,
  RadioGroup as KitRadioGroup,
  Switch as KitSwitch,
} from 'effect/ui/kit'

type Child<Msg> = View.Content<Msg> | string | false | null | undefined

/** A group option: a plain string is both label and value, as in Lobe. */
export type CheckOption =
  | string
  | {
      readonly label: string
      readonly value: string
      readonly disabled?: boolean
      /** Radio only: a second, quieter line under the label. */
      readonly description?: string
    }

const normalize = (options: ReadonlyArray<CheckOption>) =>
  options.map((option) => (typeof option === 'string' ? { label: option, value: option } : option))

// Lucide 1.x Check, Minus and Loader2, the glyphs Lobe 6.31 draws.
const glyphs = {
  check: 'M20 6 9 17l-5-5',
  minus: 'M5 12h14',
  loader: 'M21 12a9 9 0 1 1-6.219-8.56',
} as const

function Glyph<Msg>(h: Html.H<Msg>, d: string, size: number, strokeWidth: number, className: string) {
  return h.svg
    .class(className)
    .attrs({
      width: `${size}`,
      height: `${size}`,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': `${strokeWidth}`,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    })
    .children(h.path.attr('d', d))
}

type CheckboxView<Msg> = {
  readonly root: (
    b: Html.Element<Msg, never, any, any, 'button'>,
  ) => Html.Element<Msg, never, any, any, 'button'>
  readonly indicator: (
    b: Html.Element<Msg, never, any, any, 'span'>,
  ) => Html.Element<Msg, never, any, any, 'span'>
  readonly checked: boolean
  readonly indeterminate: boolean
  readonly disabled: boolean
}

// Lobe's Checkbox markup: a bare box, or a label with the box and secondary text when disabled.
function drawCheckbox<Msg>(
  h: Html.H<Msg>,
  cb: CheckboxView<Msg>,
  shape: 'square' | 'circle',
  label: Child<Msg> | ReadonlyArray<Child<Msg>>,
  tabIndex?: number,
) {
  const box = cb
    .root(h.button.class('lobe-checks-box').attr('data-shape', shape))
    .attr('tabindex', tabIndex?.toString())
    .children(
      (cb.checked || cb.indeterminate) &&
        cb
          .indicator(h.span.class('lobe-checks-indicator'))
          .children(Glyph(h, cb.indeterminate ? glyphs.minus : glyphs.check, 16, 3, 'lobe-checks-glyph')),
    )
  if (label === undefined || label === null || label === false) return box
  return h.label
    .class('lobe-checks-item')
    .attrs({ 'data-shape': shape, 'data-disabled': cb.disabled ? '' : undefined })
    .children(
      h.span.class('lobe-checks-control').children(box),
      h.span.class('lobe-checks-text').children(label),
    )
}

/**
 * Lobe Checkbox: controlled `checked`, optional `indeterminate` (shown as a dash,
 * `aria-checked="mixed"`), `disabled` and `shape`. A click asks for `!checked`
 * through `onChange`; clear `indeterminate` when storing it. Space toggles, Enter does not.
 * Give each checkbox in one view a distinct `key`.
 */
export function Checkbox<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly checked?: boolean
    readonly indeterminate?: boolean
    readonly disabled?: boolean
    readonly tabIndex?: number
    readonly shape?: 'square' | 'circle'
    /** Visible label; without it pass `ariaLabel`. */
    readonly label?: Child<Msg> | ReadonlyArray<Child<Msg>>
    readonly ariaLabel?: string
    readonly name?: string
    readonly value?: string
    readonly onChange?: (checked: boolean) => NoInfer<Msg>
  },
) {
  const { onChange } = options
  return KitCheckbox(h, {
    key: options.key,
    props: {
      checked: options.checked,
      indeterminate: options.indeterminate,
      disabled: options.disabled,
      name: options.name,
      value: options.value,
    },
    onEmit: onChange && { Toggled: ({ checked }: { readonly checked: boolean }) => onChange(checked) },
    view: (cb) => {
      const drawn = drawCheckbox(h, cb, options.shape ?? 'square', options.label, options.tabIndex)
      return options.ariaLabel ? drawn.attr('aria-label', options.ariaLabel) : drawn
    },
  })
}

/**
 * Lobe CheckboxGroup: `options` with the ticked `value` list, horizontal by default.
 * `allLabel` adds a select-all parent checkbox that is half ticked while some options are:
 * from mixed it ticks all, from all it clears, and from none it restores the last mix,
 * as Base UI's parent checkbox does. Disabled options keep their state.
 */
export function CheckboxGroup<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly options: ReadonlyArray<CheckOption>
    readonly value: ReadonlyArray<string>
    readonly onChange: (value: ReadonlyArray<string>) => NoInfer<Msg>
    /** Accessible name of the group. */
    readonly label: string
    readonly allLabel?: string
    readonly horizontal?: boolean
    readonly disabled?: boolean
    readonly shape?: 'square' | 'circle'
    readonly name?: string
  },
) {
  const items = normalize(options.options)
  const shape = options.shape ?? 'square'
  const { onChange } = options
  return KitCheckboxGroup(h, {
    key: options.key,
    props: {
      value: options.value,
      allValues: items.map((item) => item.value),
      disabled: options.disabled,
      name: options.name,
    },
    onEmit: { Updated: ({ value }: { readonly value: ReadonlyArray<string> }) => onChange(value) },
    view: (group) =>
      group
        .root(h.div.class('lobe-checks-group'))
        .attrs({
          role: 'group',
          'aria-label': options.label,
          'data-horizontal': `${options.horizontal ?? true}`,
        })
        .children(
          options.allLabel !== undefined &&
            KitCheckbox(h, {
              key: 'all',
              props: { parent: true },
              view: (cb) => drawCheckbox(h, cb, shape, options.allLabel),
            }),
          ...items.map((item) =>
            KitCheckbox(h, {
              key: item.value,
              props: { value: item.value, disabled: item.disabled },
              view: (cb) => drawCheckbox(h, cb, shape, item.label),
            }),
          ),
        ),
  })
}

/**
 * Lobe RadioGroup: `options` with the picked `value` (or `null`), horizontal by default.
 * One radio is in the tab order; arrow keys move to the next enabled radio and pick it.
 * `label` draws Lobe's caption above the options and names the group; otherwise pass `ariaLabel`.
 */
export function RadioGroup<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly options: ReadonlyArray<CheckOption>
    readonly value: string | null
    readonly onChange: (value: string) => NoInfer<Msg>
    readonly label?: string
    readonly ariaLabel?: string
    readonly horizontal?: boolean
    readonly disabled?: boolean
    readonly name?: string
  },
) {
  const items = normalize(options.options)
  const horizontal = `${options.horizontal ?? true}`
  const labelId = h.id('radio-label', options.key)
  const { onChange } = options
  const group = KitRadioGroup(h, {
    key: options.key,
    props: {
      value: options.value,
      items: items.map(({ value, disabled }) => ({ value, disabled })),
      disabled: options.disabled,
      name: options.name,
    },
    onEmit: { Picked: ({ value }: { readonly value: string }) => onChange(value) },
    view: (radios) =>
      radios
        .root(h.div.class('lobe-checks-radio-group'))
        .attrs({
          'aria-labelledby': options.label === undefined ? undefined : labelId,
          'aria-label': options.label === undefined ? options.ariaLabel : undefined,
          'data-horizontal': horizontal,
        })
        .children(
          ...items.map((item) => {
            const disabled = options.disabled === true || item.disabled === true
            return h.label
              .class('lobe-checks-item')
              .attr('data-disabled', disabled ? '' : undefined)
              .attr('data-radio', '')
              .children(
                radios
                  .radio({ element: h.button.class('lobe-checks-radio'), value: item.value })
                  .children(
                    radios.indicator({ element: h.span.class('lobe-checks-dot'), value: item.value }),
                  ),
                h.span
                  .class('lobe-checks-text')
                  .children(
                    item.description === undefined
                      ? item.label
                      : h.span
                          .class('lobe-checks-radio-text')
                          .children(
                            h.span.children(item.label),
                            h.span.class('lobe-checks-radio-description').children(item.description),
                          ),
                  ),
              )
          }),
        ),
  })
  if (options.label === undefined) return group
  return h.div
    .class('lobe-checks-radio-field')
    .attr('data-horizontal', horizontal)
    .children(h.div.class('lobe-checks-radio-label').attr('id', labelId).children(options.label), group)
}

/**
 * Lobe Switch: controlled `checked`, `size` default (36 × 22) or small (28 × 16), `disabled`
 * and `loading` (disabled, `aria-busy`, spinner in the thumb). Space and Enter toggle it.
 * `label` and `description` draw Lobe's setting row; otherwise pass `ariaLabel`.
 * Give each labelled switch in one view a distinct `key`.
 */
export function Switch<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly checked: boolean
    readonly onChange: (checked: boolean) => NoInfer<Msg>
    readonly size?: 'default' | 'small'
    readonly disabled?: boolean
    readonly loading?: boolean
    readonly label?: string
    readonly description?: string
    readonly ariaLabel?: string
    readonly name?: string
  },
) {
  const size = options.size ?? 'default'
  const field = options.label !== undefined || options.description !== undefined
  const id = h.id('switch', options.key)
  const descriptionId = h.id('switch-description', options.key)
  const { onChange } = options
  const control = KitSwitch(h, {
    props: {
      checked: options.checked,
      disabled: options.disabled === true || options.loading === true,
      name: options.name,
    },
    onToggle: ({ checked }) => onChange(checked),
    view: (parts) =>
      parts
        .root(
          h.button.class('lobe-checks-switch').attrs({
            id: field ? id : undefined,
            'data-size': size,
            'data-loading': options.loading ? '' : undefined,
            'aria-busy': options.loading ? 'true' : undefined,
            'aria-label': options.label === undefined ? options.ariaLabel : undefined,
            'aria-describedby': options.description === undefined ? undefined : descriptionId,
          }),
        )
        .children(
          parts
            .thumb(h.span.class('lobe-checks-switch-thumb'))
            .children(
              options.loading === true &&
                Glyph(h, glyphs.loader, size === 'small' ? 8 : 12, 2, 'lobe-checks-spinner'),
            ),
        ),
  })
  if (!field) return control
  return h.div
    .class('lobe-checks-switch-field')
    .children(
      h.div
        .class('lobe-checks-switch-field-text')
        .children(
          options.label !== undefined &&
            h.label.class('lobe-checks-switch-label').attr('for', id).children(options.label),
          options.description !== undefined &&
            h.p
              .class('lobe-checks-switch-description')
              .attr('id', descriptionId)
              .children(options.description),
        ),
      control,
    )
}
