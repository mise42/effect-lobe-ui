import type { Html } from 'effect/ui/html'

type TextAreaElement<Msg> = Html.VoidElement<
  Msg,
  never,
  Html.EventsOf<'textarea'>,
  HTMLTextAreaElement,
  'textarea'
>

// A Kit Field control can provide the accessible name and validation state.
export function TextArea<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly value: string
    readonly onUpdate?: (event: { readonly value: string }) => NoInfer<Msg>
    readonly element?: TextAreaElement<Msg>
    readonly placeholder?: string
    readonly maxLength?: number
    readonly rows?: number
    readonly autoSize?: boolean | { readonly minRows?: number; readonly maxRows?: number }
    readonly disabled?: boolean
    readonly variant?: 'outlined' | 'filled'
  },
) {
  const { autoSize, disabled = false, onUpdate } = options
  const range = typeof autoSize === 'object' ? autoSize : {}
  const control = (options.element ?? h.textarea)
    .class('lobe-text-area__input')
    .attrs({
      placeholder: options.placeholder,
      maxlength: options.maxLength === undefined ? undefined : String(options.maxLength),
      rows: options.rows === undefined ? undefined : String(options.rows),
      'data-auto-size': autoSize ? '' : undefined,
    })
    .value(options.value)
    .disabled(disabled)
  return h.div
    .class('lobe-text-area')
    .attrs({
      'data-variant': options.variant,
      'data-disabled': disabled ? '' : undefined,
    })
    .style({
      '--textarea-min-rows': range.minRows === undefined ? undefined : String(range.minRows),
      '--textarea-max-height': range.maxRows === undefined ? undefined : `calc(1.5em * ${range.maxRows})`,
    })
    .children(onUpdate && !disabled ? control.on('input', ({ value }) => onUpdate({ value })) : control)
}
