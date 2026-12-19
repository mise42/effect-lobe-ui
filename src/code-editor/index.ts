import { Effect, Schema, Stream } from 'effect'
import { Mount, UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'

type Highlight = (
  value: string,
  language: string,
) => ReadonlyArray<{
  readonly text: string
  readonly className?: string
}>

const text = Schema.optional(Schema.String)
const flag = Schema.optional(Schema.Boolean)
const size = Schema.optional(Schema.Union([Schema.Number, Schema.String]))
const parts = Schema.optional(Schema.Struct({ highlight: text, textarea: text }))
const Props = Schema.Struct({
  value: text,
  defaultValue: text,
  language: text,
  highlight: Schema.optional(Schema.declare((v): v is Highlight => typeof v === 'function')),
  variant: Schema.optional(Schema.Literals(['borderless', 'filled', 'outlined'])),
  placeholder: text,
  id: text,
  name: text,
  ariaLabel: text,
  autoFocus: flag,
  disabled: flag,
  readOnly: flag,
  required: flag,
  maxLength: Schema.optional(Schema.Number),
  width: size,
  height: size,
  flex: size,
  className: text,
  classNames: parts,
  style: text,
  styles: parts,
})

export type CodeEditorProps<Msg> = typeof Props.Type & {
  readonly key?: string
  readonly onValueChange?: (value: string) => NoInfer<Msg>
}

// The textarea owns scrolling and the IME draft. Only committed text is highlighted.
const Mirror = Mount.makeStream('CodeEditorMirror', {}, (input: HTMLTextAreaElement) =>
  Stream.callback<never>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const pre = input.previousElementSibling!
        const sync = () => {
          pre.scrollTop = input.scrollTop
          pre.scrollLeft = input.scrollLeft
        }
        const start = () => input.setAttribute('data-composing', '')
        const end = () => input.removeAttribute('data-composing')
        input.addEventListener('scroll', sync)
        input.addEventListener('compositionstart', start)
        input.addEventListener('compositionend', end)
        return () => {
          input.removeEventListener('scroll', sync)
          input.removeEventListener('compositionstart', start)
          input.removeEventListener('compositionend', end)
        }
      }),
      (stop) => Effect.sync(stop),
    ),
  ),
)

const Message = UiSchema.TaggedEnum({ Edit: { value: Schema.String, composing: Schema.Boolean } })
const Events = UiSchema.TaggedEnum({ Changed: { value: Schema.String } })
const length = (value: number | string) => (typeof value === 'number' ? `${value}px` : value)

const Editor = Html.component({
  name: 'LobeCodeEditor',
  props: Props,
  model: Schema.Struct({ value: Schema.String }),
  message: Message,
  events: Events,
}).make({
  init: ({ props }) => ({ value: props.defaultValue ?? '' }),
  update: {
    Edit: ($, { value, composing }) => {
      const p = $.props
      if (composing || p.disabled || p.readOnly || value === (p.value ?? $.model.value)) return $.model
      const next = p.value === undefined ? $.evolve({ value }) : $
      return next.emit(Events.Changed({ value }))
    },
  },
  view: (h, model) => {
    const p = h.props
    const value = p.value ?? model.value
    const variant = p.variant ?? 'borderless'
    const tokens = value ? p.highlight?.(value, p.language ?? 'markdown') : undefined
    // A lossy tokenizer would put the caret over different characters.
    const highlighted = tokens && tokens.map((token) => token.text).join('') === value
    return h.div
      .attrs({
        class: Html.classNames(
          'lobe-code-editor lobe-code-editor-native',
          variant === 'borderless' && 'lobe-code-editor-borderless',
          p.className,
        ),
        'data-variant': variant,
        'data-highlighted': highlighted ? '' : undefined,
        style: `width:${length(p.width ?? '100%')};height:${length(p.height ?? 'fit-content')};${p.flex === undefined ? '' : `flex:${p.flex};`}${p.style ?? ''}`,
      })
      .children(
        h.pre
          .attrs({
            class: Html.classNames(
              'lobe-code-editor-highlight lobe-code-editor__highlight',
              p.classNames?.highlight,
            ),
            style: p.styles?.highlight,
            'aria-hidden': 'true',
          })
          .children(
            highlighted
              ? tokens.map((token) => h.span.attr('class', token.className).children(token.text))
              : value || p.placeholder || '',
          ),
        h.textarea
          .attrs({
            class: Html.classNames('lobe-code-editor__textarea', p.classNames?.textarea),
            style: p.styles?.textarea,
            id: p.id,
            name: p.name,
            'aria-label': p.ariaLabel,
            placeholder: p.placeholder,
            maxlength: p.maxLength?.toString(),
            readonly: p.readOnly ? '' : undefined,
            required: p.required ? '' : undefined,
            autofocus: p.autoFocus ? '' : undefined,
            autocapitalize: 'off',
            autocomplete: 'off',
            autocorrect: 'off',
            spellcheck: 'false',
            'data-gramm': 'false',
          })
          .disabled(p.disabled ?? false)
          .value(value)
          .onMount(Mirror())
          .on('input', ({ value, composing }) => Message.Edit({ value, composing }))
          .on('compositionend', ({ value }) => Message.Edit({ value, composing: false })),
      )
  },
})

export function CodeEditor<Msg>(h: Html.H<Msg>, options: CodeEditorProps<Msg>) {
  const { key, onValueChange, ...props } = options
  return Editor(h, { key, props, onEmit: { Changed: ({ value }) => onValueChange?.(value) } })
}
