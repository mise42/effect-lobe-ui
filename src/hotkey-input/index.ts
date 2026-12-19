import { Schema } from 'effect'
import { Command, UiSchema } from 'effect/ui'
import { Html, HtmlCommand } from 'effect/ui/html'
import { classes as c } from '../../lib/styles/hotkey-input'
import { ActionIcon } from '../actions/index'
import { Hotkey } from '../hotkey/index'

const text = Schema.optional(Schema.String)
const flag = Schema.optional(Schema.Boolean)
const Props = Schema.Struct({
  value: text,
  defaultValue: text,
  resetValue: text,
  placeholder: text,
  className: text,
  style: text,
  ariaLabel: text,
  allowReset: flag,
  allowClear: flag,
  disabled: flag,
  isApple: flag,
  shadow: flag,
  hotkeyConflicts: Schema.optional(Schema.Array(Schema.String)),
  variant: Schema.optional(Schema.Literals(['outlined', 'filled', 'borderless'])),
  texts: Schema.optional(
    Schema.Struct({ clear: text, reset: text, conflicts: text, invalidCombination: text }),
  ),
})
export type HotkeyInputProps<Msg> = typeof Props.Type & {
  readonly key?: string
  readonly onFocus?: () => NoInfer<Msg>
  readonly onBlur?: () => NoInfer<Msg>
  readonly onChange?: (value: string) => NoInfer<Msg>
  readonly onClear?: (currentValue: string) => NoInfer<Msg>
  readonly onReset?: (currentValue: string, resetValue: string) => NoInfer<Msg>
  readonly onConflict?: (value: string) => NoInfer<Msg>
}

const Msg = UiSchema.TaggedEnum({
  Activate: {},
  Focus: {},
  Blur: {},
  Release: {},
  Cancel: {},
  Key: { code: Schema.String, apple: Schema.Boolean },
  Clear: {},
  Reset: {},
})
const Events = UiSchema.TaggedEnum({
  Focused: {},
  Blurred: {},
  Changed: { value: Schema.String },
  Conflict: { value: Schema.String },
  Cleared: { previous: Schema.String },
  Reset: { previous: Schema.String, value: Schema.String },
})
const input = Html.ref('HotkeyInput', 'input')
const blur = HtmlCommand.Blur.make({ ref: input }).pipe(Command.asNoop)
const modifiers = ['ctrl', 'meta', 'mod', 'alt', 'shift']
function canonical(value: string) {
  return value.replaceAll('++', '+equal').split('+').sort().join('+')
}

const Recorder = Html.component({
  name: 'HotkeyInput',
  props: Props,
  events: Events,
  message: Msg,
  model: Schema.Struct({
    value: Schema.String,
    recording: Schema.Boolean,
    modifiers: Schema.Array(Schema.String),
    regular: Schema.String,
    error: Schema.Literals(['', 'conflicts', 'invalidCombination']),
  }),
}).make({
  init: ({ props }) => ({
    value: props.value ?? props.defaultValue ?? '',
    recording: false,
    modifiers: [],
    regular: '',
    error: '' as const,
  }),
  onPropsChange: (next, prev) => (next.disabled && !prev.disabled ? Msg.Cancel() : undefined),
  update: ($, msg) => {
    const m = $.model,
      p = $.props
    const previous = p.value ?? m.value
    switch (msg._tag) {
      case 'Activate':
        return p.disabled || m.recording
          ? m
          : $.run(HtmlCommand.Focus.make({ ref: input }).pipe(Command.asNoop))
      case 'Focus':
        return $.evolve({ recording: true, modifiers: [], regular: '', error: '' }).emit(Events.Focused())
      case 'Key': {
        let key = msg.code
          .toLowerCase()
          .replace(/^(key|digit|numpad)/, '')
          .replace(/^(control|shift|alt|meta|os)(left|right)$/, '$1')
          .replace(/^control$/, 'ctrl')
          .replace(/^os$/, 'meta')
        if (key === (msg.apple ? 'meta' : 'ctrl')) key = 'mod'
        if (!modifiers.includes(key)) return $.evolve({ regular: key })
        return m.modifiers.includes(key) ? m : $.evolve({ modifiers: [...m.modifiers, key] })
      }
      case 'Cancel': {
        if (!m.recording) return m
        const cleared = $.evolve({ modifiers: [], regular: '' })
        return p.disabled ? cleared : cleared.run(blur)
      }
      case 'Release':
        return m.regular && m.modifiers.length
          ? $.run(blur)
          : $.evolve({ error: 'invalidCombination' }).run(blur)
      case 'Blur': {
        const done = $.evolve({ recording: false }).emit(Events.Blurred())
        if (p.disabled || !m.regular || !m.modifiers.length) return done
        const value = [...m.modifiers, m.regular].join('+')
        if (p.hotkeyConflicts?.some((key) => key !== p.resetValue && canonical(key) === canonical(value))) {
          return done.evolve({ error: 'conflicts' }).emit(Events.Conflict({ value }))
        }
        return value === previous ? done : done.evolve({ value }).emit(Events.Changed({ value }))
      }
      case 'Clear':
      case 'Reset': {
        const value = msg._tag === 'Clear' ? '' : (p.resetValue ?? '')
        return $.evolve({ value, error: '' })
          .emit(Events.Changed({ value }))
          .emit(msg._tag === 'Clear' ? Events.Cleared({ previous }) : Events.Reset({ previous, value }))
      }
    }
  },
  view: (h, m) => {
    const p = h.props
    const { disabled, texts, variant, placeholder = 'Press keys to record shortcut' } = p
    const value = p.value ?? m.value
    const keys = m.recording
      ? m.modifiers.length
        ? [...m.modifiers, ...(m.regular ? [m.regular] : [])].join('+')
        : ''
      : value
    const error =
      m.error &&
      (texts?.[m.error] ??
        (m.error === 'conflicts'
          ? 'This shortcut conflicts with an existing one.'
          : 'Shortcut must include a modifier key (Ctrl, Alt, Shift) and only one regular key.'))
    const action = (name: 'reset' | 'clear', title: string) =>
      ActionIcon(h, {
        label: title,
        title,
        icon: c[name],
        size: 'small',
        onClick: name === 'reset' ? Msg.Reset() : Msg.Clear(),
      }).class(`lobe-hotkey-input__${name}`)
    return h.div
      .class(Html.classNames('lobe-hotkey-input', c.wrapper, p.className))
      .attrs({
        style: p.style,
        'data-variant': variant,
        'data-recording': m.recording ? '' : undefined,
        'data-error': m.error ? '' : undefined,
        'data-disabled': disabled ? '' : undefined,
        'data-shadow': p.shadow ? '' : undefined,
      })
      .children(
        h.div
          .on('click', Msg.Activate(), { preventDefault: true })
          .class(
            Html.classNames(
              'lobe-hotkey-input__control',
              c.control[variant ?? 'outlined'][m.recording ? 'focused' : m.error ? 'error' : 'idle'],
              disabled && c.disabled,
              p.shadow && c.shadow,
            ),
          )
          .children(
            h.div
              .class(`lobe-hotkey-input__value ${c.value}`)
              .children(
                keys
                  ? Hotkey(h, { keys })
                  : h.span.class(`lobe-hotkey-input__placeholder ${c.placeholder}`).children(placeholder),
              ),
            h.input
              .ref(input)
              .class(`lobe-hotkey-input__input ${c.input}`)
              .disabled(!!disabled && !m.recording)
              .attrs({
                'aria-disabled': disabled ? 'true' : undefined,
                readonly: '',
                'aria-label': p.ariaLabel ?? placeholder,
                'aria-invalid': m.error ? 'true' : undefined,
              })
              .on('focus', Msg.Focus())
              .on('blur', Msg.Blur())
              .on(
                'keydown',
                ({ key, code, composing, ctrl, alt, meta, shift }) => {
                  if (disabled || composing || !code || (key === 'Tab' && !ctrl && !alt && !meta)) return
                  if (key === 'Escape' && !ctrl && !alt && !meta && !shift) return Msg.Cancel()
                  return Msg.Key({
                    code,
                    apple: p.isApple ?? /mac|iphone|ipod|ipad|ios/i.test(navigator.userAgent),
                  })
                },
                { preventDefault: true },
              )
              .on(
                'keyup',
                ({ composing }) =>
                  !composing && (m.regular || m.modifiers.length) ? Msg.Release() : undefined,
                { preventDefault: true },
              ),
            !m.recording &&
              !!value &&
              !disabled &&
              (p.allowReset !== false || p.allowClear) &&
              h.div
                .class('lobe-hotkey-input__actions')
                .children(
                  p.allowReset !== false &&
                    value !== (p.resetValue ?? '') &&
                    action('reset', texts?.reset ?? 'Reset to default'),
                  p.allowClear && action('clear', texts?.clear ?? 'Clear binding'),
                ),
          ),
        error && h.div.class(`lobe-hotkey-input__error ${c.error}`).attr('role', 'alert').children(error),
      )
  },
})

export function HotkeyInput<Msg>(h: Html.H<Msg>, options: HotkeyInputProps<Msg>) {
  const { key, onChange, onFocus, onBlur, onConflict, onClear, onReset, ...props } = options
  return Recorder(h, {
    key,
    props,
    onEmit: {
      Focused: () => onFocus?.(),
      Blurred: () => onBlur?.(),
      Changed: ({ value }) => onChange?.(value),
      Cleared: ({ previous }) => onClear?.(previous),
      Reset: ({ previous, value }) => onReset?.(previous, value),
      Conflict: ({ value }) => onConflict?.(value),
    },
  })
}
