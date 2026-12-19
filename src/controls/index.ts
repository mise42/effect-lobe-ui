import { Effect, Stream } from 'effect'
import { Mount, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Button as KitButton, Input as KitInput, ToggleGroup } from 'effect/ui/kit'
import { classes } from '../../lib/styles/controls'
import { Icon, type IconNode } from '../actions/index'

const { buttonLooks, buttonParts: part, inputRoot, inputControl, inputPrefix } = classes

const flag = (on: boolean | undefined) => (on ? '' : undefined)

// View.Input also accepts arrays of children, so check for Lucide's [tag, attrs] tuples.
const isIconNode = <Msg>(icon: View.Input<Msg> | IconNode): icon is IconNode =>
  Array.isArray(icon) &&
  icon.every(
    (node) =>
      Array.isArray(node) && typeof node[0] === 'string' && typeof node[1] === 'object' && node[1] !== null,
  )

type Anchor<Msg> = Html.Element<Msg, never, Html.EventsOf<'a'>, HTMLAnchorElement, 'a'>
type NativeButton<Msg> = Html.Element<Msg, never, Html.EventsOf<'button'>, HTMLButtonElement, 'button'>
type ButtonOptions<Msg> = {
  /** An empty label with an `icon` draws a square icon button; name it with `.attr('aria-label', …)`. */
  readonly label: View.Input<Msg>
  /** `text` is Lobe's legacy `type="text"`, which 6.31 draws as its borderless ghost button. */
  readonly variant?: 'default' | 'primary' | 'text' | 'link'
  readonly danger?: boolean
  readonly disabled?: boolean
  /** Shows a spinner and ignores presses, keeping focus; a submit button doesn't submit meanwhile. */
  readonly loading?: boolean
  /** A custom view or Lucide icon data, drawn at Lobe's small size. */
  readonly icon?: View.Input<Msg> | IconNode
  readonly iconPosition?: 'start' | 'end'
  readonly htmlType?: 'button' | 'submit' | 'reset'
  readonly size?: 'small' | 'middle' | 'large'
  readonly href?: string
  readonly target?: string
  readonly download?: string | boolean
  /** Supply a router's anchor instead of the default h.a. */
  readonly anchor?: Anchor<Msg>
  /** Fills the width of its container. */
  readonly block?: boolean
  readonly onPress?: NoInfer<Msg>
}

export function Button<Msg>(
  h: Html.H<Msg>,
  options: ButtonOptions<Msg> & { href?: undefined; anchor?: undefined },
): NativeButton<Msg>
export function Button<Msg>(
  h: Html.H<Msg>,
  options: ButtonOptions<Msg> & ({ href: string } | { anchor: Anchor<Msg> }),
): Anchor<Msg>
export function Button<Msg>(h: Html.H<Msg>, options: ButtonOptions<Msg>): NativeButton<Msg> | Anchor<Msg>
export function Button<Msg>(h: Html.H<Msg>, options: ButtonOptions<Msg>) {
  const variant = options.variant ?? 'default'
  const { loading, icon, label, size = 'middle', href, target, download, anchor, onPress } = options
  const busy = loading === true
  const disabled = options.disabled === true
  const iconOnly = label === '' && (icon !== undefined || loading !== undefined)
  const look = `${variant}${options.danger ? ' danger' : ''}${iconOnly ? ' icon-only' : ''}` as const
  // Like Lobe, the spinner box is drawn once the caller manages `loading`, so it can grow in and out.
  const spinner = (shown: string) =>
    h.span
      .class(shown)
      .attr('aria-hidden', 'true')
      .children(
        h.span
          .class(busy ? part.visualShown : part.visual)
          .children(busy ? h.span.class(part.spinner) : null),
      )
  const link = () => {
    const a = (anchor ?? h.a).attrs({
      ...(disabled || href !== undefined ? { href: disabled ? undefined : href } : {}),
      ...(target !== undefined ? { target } : {}),
      ...(download !== undefined
        ? { download: typeof download === 'string' ? download : flag(download) }
        : {}),
      'aria-disabled': busy || disabled ? 'true' : undefined,
    })
    if (disabled || busy) return a.on('click', () => undefined, { preventDefault: 'always' })
    return onPress === undefined ? a : a.on('click', onPress)
  }
  const root =
    href !== undefined || anchor
      ? link()
      : KitButton(h, {
          props: {
            disabled: disabled || busy,
            focusableWhenDisabled: busy,
            type: options.htmlType,
          },
          onPress,
        })
  return root
    .class(
      Html.classNames(
        buttonLooks[size][look],
        options.block && part.block,
        options.iconPosition === 'end' && part.iconEnd,
      ),
    )
    .attrs({
      'data-variant': variant,
      'data-size': size,
      'data-shape': 'default',
      'data-danger': flag(options.danger),
      'data-loading': flag(busy),
      'data-block': flag(options.block),
      'aria-busy': busy ? 'true' : undefined,
    })
    .children(
      icon
        ? h.span
            .class(part.icon)
            .children(
              h.span
                .class(busy ? part.glyphHidden : part.glyph)
                .children(isIconNode(icon) ? Icon(h, { icon, size: 'small' }) : icon),
              loading === undefined ? null : spinner(part.spinnerStacked),
            )
        : loading === undefined
          ? null
          : spinner(busy || label === '' ? part.spinnerSlotShown : part.spinnerSlot),
      label === '' ? null : label,
    )
}

// Effect exposes compositionend directly, but not compositionstart.
const CompositionStart = Mount.makeStream('InputCompositionStart', {}, (input: HTMLInputElement) =>
  Stream.fromEventListener(input, 'compositionstart').pipe(Stream.map(() => ({ value: input.value }))),
)

const Clear = Mount.makeStream('InputClear', {}, (button: HTMLButtonElement) =>
  Stream.fromEventListener(button, 'click').pipe(
    Stream.tap(() =>
      Effect.sync(() => {
        const input = button.parentElement!.querySelector('input')!
        input.value = ''
        input.dispatchEvent(new Event('input', { bubbles: true }))
        input.focus()
      }),
    ),
    Stream.drain,
  ),
)

const cross: IconNode = [['path', { d: 'M18 6 6 18M6 6l12 12' }]]

type InputOptions<Msg> = {
  readonly value: string
  /** Fallback name when there is no explicit name or id. */
  readonly placeholder?: string
  /** Accessible name when no `<label for>` points at the field. */
  readonly label?: string
  /** Lets a `<label for>` name the field. */
  readonly id?: string
  /**
   * Native attributes on the input. Chained `.attr()` calls target the wrapper.
   * Use HTML spellings and `''` for boolean attributes. Dedicated options take precedence.
   */
  readonly inputAttrs?: Html.Attributes
  readonly size?: 'small' | 'middle' | 'large'
  readonly element?: Html.VoidElement<Msg, never, Html.EventsOf<'input'>, HTMLInputElement, 'input'>
  readonly suffix?: View.Input<Msg>
  readonly allowClear?: boolean
  readonly clearLabel?: string
  readonly onClear?: NoInfer<Msg>
  readonly onCompositionStart?: (event: Html.CompositionPayload) => NoInfer<Msg>
  readonly onCompositionEnd?: (event: Html.CompositionPayload) => NoInfer<Msg>
  /** Defaults to outlined in light themes and filled in dark themes. */
  readonly variant?: 'outlined' | 'filled'
  /** Lucide icon data shown before the text, such as a search glass. */
  readonly prefix?: IconNode
  readonly maxLength?: number
  readonly type?: 'text' | 'number'
  /** Bounds of a `number` field; a value outside them fails the form's native validation. */
  readonly min?: number
  readonly max?: number
  readonly step?: number
  readonly onUpdate: (event: { readonly value: string }) => NoInfer<Msg>
}

export function Input<Msg>(h: Html.H<Msg>, options: InputOptions<Msg>) {
  const size = options.size ?? 'middle'
  const attrs = options.inputAttrs ?? {}
  const id = options.id ?? attrs.id
  const placeholder = options.placeholder ?? attrs.placeholder
  const fallback = id === undefined && attrs['aria-labelledby'] === undefined ? placeholder : undefined
  const type = options.type ?? attrs.type
  const number = type === 'number'
  const num = (n: number | undefined) => (n === undefined ? undefined : String(n))
  const step = num(options.step) ?? attrs.step ?? (number ? '1' : undefined)
  const disabled = attrs.disabled !== undefined
  const { onCompositionStart, onCompositionEnd, onClear } = options
  let element = options.element ?? h.input
  if (onCompositionStart) element = element.onMount(CompositionStart().pipe(Mount.map(onCompositionStart)))
  if (onCompositionEnd) element = element.on('compositionend', onCompositionEnd)
  const clear =
    options.allowClear && options.value && !disabled && attrs.readonly === undefined
      ? h.button
          .class(classes.clear)
          .attrs({
            type: 'button',
            tabindex: '-1',
            'aria-label': options.clearLabel ?? 'Clear',
            'data-lobe-input-clear': '',
          })
          .on('mousedown', () => undefined, { preventDefault: 'always' })
          .onMount(Clear())
          .children(Icon(h, { icon: cross, size: 10, className: classes.clearIcon }))
      : null
  return h.div
    .class(inputRoot[options.variant ?? 'outlined'][size])
    .attrs({ 'data-variant': options.variant, 'data-size': size, 'data-disabled': flag(disabled) })
    .children(
      options.prefix ? h.span.class(inputPrefix).children(Icon(h, { icon: options.prefix })) : null,
      KitInput(h, {
        element,
        props: { value: options.value, disabled },
        onUpdate: options.onUpdate,
      })
        .class(inputControl)
        .attrs({
          ...attrs,
          id,
          type,
          min: num(options.min) ?? attrs.min,
          max: num(options.max) ?? attrs.max,
          step,
          inputmode:
            attrs.inputmode ??
            (number ? (Number.isInteger(Number(step)) ? 'numeric' : 'decimal') : undefined),
          maxlength: num(options.maxLength) ?? attrs.maxlength,
          placeholder,
          'aria-label': options.label ?? attrs['aria-label'] ?? fallback,
        }),
      clear && onClear !== undefined ? clear.on('click', onClear) : clear,
      options.suffix != null ? h.span.class(classes.inputSuffix).children(options.suffix) : null,
    )
}

// Lucide Eye and EyeOff (ISC), as used by Lobe 6.31.
const eye: IconNode = [
  [
    'path',
    {
      d: 'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0',
    },
  ],
  ['circle', { cx: 12, cy: 12, r: 3 }],
]
const eyeOff: IconNode = [
  [
    'path',
    {
      d: 'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49',
    },
  ],
  ['path', { d: 'M14.084 14.158a3 3 0 0 1-4.242-4.242' }],
  [
    'path',
    {
      d: 'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143',
    },
  ],
  ['path', { d: 'm2 2 20 20' }],
]

export function InputPassword<Msg>(
  h: Html.H<Msg>,
  options: Omit<InputOptions<Msg>, 'type'> & {
    readonly visible?: boolean
    readonly visibilityToggleLabels?: { readonly show?: string; readonly hide?: string }
  } & (
      | { readonly visibilityToggle: false }
      | {
          readonly visibilityToggle?: true
          readonly onVisibleChange: (visible: boolean) => NoInfer<Msg>
        }
    ),
) {
  const { visible = false, visibilityToggleLabels: labels } = options
  const label = visible ? (labels?.hide ?? 'Hide password') : (labels?.show ?? 'Show password')
  const toggle =
    options.visibilityToggle === false
      ? null
      : h.button
          .class(classes.passwordToggle)
          .attrs({ type: 'button', tabindex: '-1', title: label, 'aria-label': label })
          .disabled(options.inputAttrs?.disabled !== undefined)
          .on('mousedown', () => undefined, { preventDefault: 'always' })
          .on('click', () => options.onVisibleChange(!visible))
          .children(Icon(h, { icon: visible ? eye : eyeOff, size: 16 }))
  return Input(h, {
    ...options,
    inputAttrs: { ...options.inputAttrs, type: visible ? 'text' : 'password' },
    suffix: toggle ? [options.suffix, toggle].flat() : options.suffix,
  }).class('lobe-input-password')
}

export type SegmentedOption = {
  readonly label: string
  readonly value: string
  readonly disabled?: boolean
}

/**
 * A row of mutually exclusive choices (Lobe `Segmented`), controlled by the parent: pressing an
 * option calls `onChange` with its value, and pressing the selected one changes nothing. Arrow
 * keys move between options and Space or Enter picks one.
 */
export function Segmented<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly value: string
    readonly options: ReadonlyArray<SegmentedOption>
    readonly onChange: (value: string) => NoInfer<Msg>
    /** Accessible name of the group, when no visible label names it. */
    readonly label?: string
    readonly disabled?: boolean
    /** Fills the width of its container, sharing it between the options. */
    readonly block?: boolean
    /** Tells apart several segmented controls drawn in one view. */
    readonly key?: string
  },
) {
  const { block } = options
  return ToggleGroup(h, {
    key: options.key,
    props: {
      value: [options.value],
      items: options.options.map(({ value, disabled }) => ({
        value,
        disabled,
      })),
      disabled: options.disabled,
    },
    onEmit: ({ value: [picked] }) => (picked === undefined ? undefined : options.onChange(picked)),
    view: (group) =>
      group
        .root(
          h.div.class(block ? classes.segmentedBlock : classes.segmented).attrs({
            'aria-label': options.label,
            'data-variant': 'filled',
            'data-size': 'middle',
            'data-block': flag(block),
          }),
        )
        .children(
          options.options.map(({ label, value }) =>
            group
              .item({
                element: h.button.class(block ? classes.segmentedItemBlock : classes.segmentedItem),
                value,
              })
              .attrs({ 'data-segmented-item': '', 'data-effect-segment': '' })
              .children(h.span.class(classes.segmentedLabel).children(label)),
          ),
        ),
  })
}
