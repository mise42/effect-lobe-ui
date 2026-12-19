import { Effect, Schema, Stream } from 'effect'
import { Component, Mount, UiSchema } from 'effect/ui'
import { Html, HtmlSubscription } from 'effect/ui/html'
import { classes } from '../../lib/styles/search-bar'
import { Icon, type IconNode } from '../actions/index'
import { Input } from '../controls/index'
import { Hotkey } from '../hotkey/index'

const Size = Schema.Literals(['small', 'middle', 'large'])
const Variant = Schema.Literals(['outlined', 'filled', 'borderless'])

export type SearchBarSize = typeof Size.Type
export type SearchBarVariant = typeof Variant.Type

const Props = Schema.Struct({
  value: Schema.optional(Schema.String),
  defaultValue: Schema.optional(Schema.String),
  placeholder: Schema.optional(Schema.String),
  label: Schema.optional(Schema.String),
  id: Schema.optional(Schema.String),
  size: Schema.optional(Size),
  variant: Schema.optional(Variant),
  maxLength: Schema.optional(Schema.Number),
  loading: Schema.optional(Schema.Boolean),
  allowClear: Schema.optional(Schema.Boolean),
  clearLabel: Schema.optional(Schema.String),
  enableShortKey: Schema.optional(Schema.Boolean),
  shortKey: Schema.optional(Schema.String),
})

const Model = Schema.Struct({
  value: Schema.String,
  focused: Schema.Boolean,
  focusSeq: Schema.Number,
})

const Message = UiSchema.TaggedEnum({
  Edited: { value: Schema.String },
  Focused: {},
  Blurred: {},
  Search: {},
  Clear: {},
  ShortcutFocused: {},
  Noop: {},
})

const Events = UiSchema.TaggedEnum({
  InputChanged: { value: Schema.String },
  Searched: { value: Schema.String },
  Cleared: {},
})

const searchIcon: IconNode = [
  ['path', { d: 'm21 21-4.34-4.34' }],
  ['circle', { cx: '11', cy: '11', r: '8' }],
]
const loaderIcon: IconNode = [['path', { d: 'M21 12a9 9 0 1 1-6.219-8.56' }]]
const xIcon: IconNode = [
  ['path', { d: 'M18 6 6 18' }],
  ['path', { d: 'm6 6 12 12' }],
]

const shortcutKeyMap: Readonly<Record<string, string>> = {
  enter: 'Enter',
  esc: 'Escape',
  escape: 'Escape',
  space: ' ',
  tab: 'Tab',
  backspace: 'Backspace',
  slash: '/',
  equal: '=',
  minus: '-',
  period: '.',
  comma: ',',
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
}

const parseShortcut = ({ enableShortKey, shortKey = 'mod+k' }: typeof Props.Type) => {
  if (!enableShortKey || !shortKey) return
  const keys = (shortKey.includes('+') ? shortKey : `mod+${shortKey}`).toLowerCase()
  const parts = keys.replaceAll('++', '+equal').split('+')
  const key = parts.pop()
  const modifiers = ['ctrl', 'control', 'commandorcontrol', 'meta', 'mod', 'alt', 'shift']
  if (!key || modifiers.includes(key) || parts.some((part) => !modifiers.includes(part))) return
  const shift = parts.includes('shift')
  return {
    keys,
    key: shortcutKeyMap[key] ?? (shift ? key.toUpperCase() : key),
    mod: parts.includes('mod') || parts.includes('commandorcontrol'),
    ctrl: parts.includes('ctrl') || parts.includes('control'),
    meta: parts.includes('meta'),
    alt: parts.includes('alt'),
    shift,
  }
}

const FocusInput = Mount.make(
  'SearchBarFocusInput',
  { args: { seq: Schema.Number } },
  (node: HTMLElement, _args, changes) =>
    Stream.runForEach(changes, ({ seq }) =>
      seq ? Effect.sync(() => node.querySelector('input')?.focus()) : Effect.void,
    ).pipe(Effect.as(Component.noop)),
)

/**
 * Lobe `SearchBar`: search input with search/loading prefix icon, clear button that preserves
 * focus, IME-safe Enter submission, and optional shortcut badge with document hotkey focusing.
 */
export const SearchBar = Html.component({
  name: 'SearchBar',
  props: Props,
  model: Model,
  message: Message,
  events: Events,
}).make({
  init: ({ props }) => ({
    value: props.defaultValue ?? '',
    focused: false,
    focusSeq: 0,
  }),
  update: {
    Edited: ($, { value }) =>
      ($.props.value === undefined ? $.evolve({ value }) : $).emit(Events.InputChanged({ value })),
    Focused: ($) => $.evolve({ focused: true }),
    Blurred: ($) => $.evolve({ focused: false }),
    Search: ($) => $.emit(Events.Searched({ value: $.props.value ?? $.model.value })),
    Clear: ($) =>
      $.evolve({
        value: $.props.value === undefined ? '' : $.model.value,
        focusSeq: $.model.focusSeq + 1,
      }).emit(Events.InputChanged({ value: '' }), Events.Cleared()),
    ShortcutFocused: ($) => $.evolve({ focused: true, focusSeq: $.model.focusSeq + 1 }),
    Noop: ($) => $.model,
  },
  subscriptions: ({ props }) => {
    const shortcut = parseShortcut(props)
    return shortcut
      ? [
          HtmlSubscription.shortcuts([
            {
              ...shortcut,
              whileTyping: true,
              message: Message.ShortcutFocused(),
            },
          ]),
        ]
      : []
  },
  view: (h, model) => {
    const currentValue = h.props.value ?? model.value
    const size = h.props.size ?? 'middle'
    const variant = h.props.variant
    const loading = h.props.loading === true
    const allowClear = h.props.allowClear !== false
    const clearLabel = h.props.clearLabel ?? 'Clear'
    const showClear = allowClear && currentValue.length > 0
    const shortcut = !model.focused && !currentValue && parseShortcut(h.props)

    const clearButton = h.button
      .class(classes.clear)
      .attrs({
        type: 'button',
        tabindex: '-1',
        'aria-label': clearLabel,
        'data-lobe-input-clear': '',
      })
      .on('mousedown', Message.Noop(), { preventDefault: 'always' })
      .on('click', Message.Clear())
      .children(Icon(h, { icon: xIcon, size: 10, className: classes.clearIcon }))

    return h.div
      .class(classes.search)
      .attrs({ 'data-loading': loading ? '' : undefined })
      .onMount(FocusInput({ seq: model.focusSeq }))
      .children(
        Input(h, {
          id: h.props.id,
          label: h.props.label,
          placeholder: h.props.placeholder ?? 'Type keywords...',
          maxLength: h.props.maxLength,
          size: size === 'large' ? 'large' : 'middle',
          variant: variant === 'borderless' ? undefined : variant,
          prefix: loading ? loaderIcon : searchIcon,
          value: currentValue,
          onUpdate: ({ value }) => Message.Edited({ value }),
        })
          .class('lobe-search-bar__input')
          .attrs({ 'data-size': size, 'data-variant': variant })
          .on('focusin', Message.Focused())
          .on('focusout', ({ within }) => (within ? undefined : Message.Blurred()))
          .on('keydown', ({ key, composing, editable }) =>
            key === 'Enter' && !composing && editable ? Message.Search() : undefined,
          )
          .children(showClear ? clearButton : null),
        shortcut &&
          Hotkey(h, {
            keys: shortcut.keys,
            compact: true,
            className: classes.tag,
            styles: { kbdStyle: 'color: inherit' },
          }),
      )
  },
})
