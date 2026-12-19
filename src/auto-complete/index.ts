import { Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Autocomplete, AutocompleteProps } from 'effect/ui/kit'
import { classes } from '../../lib/styles/auto-complete'
import { Icon } from '../actions/index'

const text = Schema.optional(Schema.String)
const flag = Schema.optional(Schema.Boolean)
const option = Schema.Struct({ value: Schema.String, label: text, disabled: flag })
export type AutoCompleteOption = typeof option.Type

const parts = Schema.optional(Schema.Struct({ input: text, popup: text, item: text }))
const fields = AutocompleteProps.fields
const Props = Schema.Struct({
  options: Schema.optional(Schema.Array(Schema.Union([Schema.String, option]))),
  value: text,
  defaultValue: text,
  open: flag,
  defaultOpen: flag,
  placeholder: text,
  prefix: text,
  suffix: text,
  emptyText: text,
  allowClear: flag,
  disabled: flag,
  readOnly: flag,
  required: flag,
  ariaLabel: text,
  name: text,
  id: text,
  form: text,
  locale: text,
  filter: fields.filter,
  limit: fields.limit,
  autoHighlight: fields.autoHighlight,
  keepHighlight: flag,
  highlightItemOnHover: flag,
  loopFocus: flag,
  openOnInputClick: flag,
  submitOnItemClick: flag,
  size: Schema.optional(Schema.Literals(['small', 'middle', 'large'])),
  variant: Schema.optional(Schema.Literals(['outlined', 'filled', 'borderless'])),
  shadow: flag,
  className: text,
  classNames: parts,
  style: text,
  styles: parts,
})

export type AutoCompleteProps<Msg> = typeof Props.Type & {
  readonly key?: string
  readonly onChange?: (value: string) => NoInfer<Msg>
  readonly onSearch?: (value: string) => NoInfer<Msg>
  readonly onOpenChange?: (open: boolean) => NoInfer<Msg>
}

const Message = UiSchema.TaggedEnum({
  Edit: { value: Schema.String },
  Toggle: { open: Schema.Boolean },
})
const Events = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
  Searched: { value: Schema.String },
  OpenChanged: { open: Schema.Boolean },
})

const Control = Html.component({
  name: 'LobeAutoComplete',
  props: Props,
  model: Schema.Struct({ value: Schema.String, open: Schema.Boolean }),
  message: Message,
  events: Events,
}).make({
  init: ({ props }) => ({ value: props.defaultValue ?? '', open: props.defaultOpen ?? false }),
  update: {
    Edit: ($, { value }) => {
      // Some IMEs follow compositionend with a final input for the same text.
      if (value === ($.props.value ?? $.model.value)) return $.model
      const next = $.props.value === undefined ? $.evolve({ value }) : $
      return next.emit(Events.Changed({ value }), Events.Searched({ value }))
    },
    Toggle: ($, { open }) => {
      const next = $.props.open === undefined ? $.evolve({ open }) : $
      return next.emit(Events.OpenChanged({ open }))
    },
  },
  view: (h, model) => {
    const p = h.props
    const size = p.size ?? 'middle'
    const root = classes.root[p.variant ?? 'outlined'][size]
    const attrs = {
      'data-size': size,
      'data-variant': p.variant,
      'data-shadow': p.shadow ? '' : undefined,
    }
    const part = (name: 'input' | 'item' | 'popup') => ({
      class: Html.classNames(classes[name], p.classNames?.[name]),
      style: p.styles?.[name],
    })
    // Kit filters and commits its label. Lobe uses value for both, even with a display label.
    const labels = new Map<string, string>()
    const items = (p.options ?? []).map((entry) => {
      const item = typeof entry === 'string' ? { value: entry } : entry
      labels.set(item.value, item.label ?? item.value)
      return { value: item.value, label: item.value, disabled: item.disabled }
    })
    return Autocomplete(h, {
      props: {
        items,
        open: !p.disabled && (p.open ?? model.open),
        value: p.value ?? model.value,
        openOnInputClick: p.openOnInputClick ?? true,
        sideOffset: 4,
        disabled: p.disabled,
        readOnly: p.readOnly,
        required: p.required,
        name: p.name,
        id: p.id,
        form: p.form,
        locale: p.locale,
        filter: p.filter,
        limit: p.limit,
        autoHighlight: p.autoHighlight,
        keepHighlight: p.keepHighlight,
        highlightItemOnHover: p.highlightItemOnHover,
        loopFocus: p.loopFocus,
        submitOnItemClick: p.submitOnItemClick,
      },
      onEmit: {
        RequestedOpen: () => Message.Toggle({ open: true }),
        RequestedClose: () => Message.Toggle({ open: false }),
        Updated: ({ value }) => Message.Edit({ value }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      view: (box) =>
        h.div.children(
          box
            .inputGroup(
              h.div.attrs({
                ...attrs,
                class: Html.classNames(p.shadow ? root.shadow : root.plain, p.className),
                style: p.style,
              }),
            )
            .children(
              p.prefix && h.span.class(classes.prefix).children(p.prefix),
              box.input(
                h.input.attrs({ ...part('input'), placeholder: p.placeholder, 'aria-label': p.ariaLabel }),
              ),
              p.allowClear &&
                box
                  .clear({ element: h.button.class(classes.clear).attr('aria-label', 'Clear') })
                  ?.children(Icon(h, { icon: [['path', { d: 'M18 6 6 18M6 6l12 12' }]], size: 14 })),
              p.suffix && h.span.class(classes.suffix).children(p.suffix),
            ),
          box
            .positioner(h.div.class(classes.positioner).attrs(attrs))
            .children(
              box
                .popup(h.div.attrs({ ...attrs, ...part('popup') }))
                .children(
                  p.emptyText &&
                    box.empty(h.div.class(box.listEmpty ? classes.empty : '')).children(p.emptyText),
                  box
                    .list(h.div.class(classes.list))
                    .children(
                      box.items.map(({ value }) =>
                        box.item({ element: h.div.attrs(part('item')), value }).children(labels.get(value)),
                      ),
                    ),
                ),
            ),
        ),
    })
  },
})

export function AutoComplete<Msg>(h: Html.H<Msg>, options: AutoCompleteProps<Msg>) {
  const { key, onChange, onSearch, onOpenChange, ...props } = options
  return Control(h, {
    key,
    props,
    onEmit: {
      Changed: ({ value }) => onChange?.(value),
      Searched: ({ value }) => onSearch?.(value),
      OpenChanged: ({ open }) => onOpenChange?.(open),
    },
  })
}
