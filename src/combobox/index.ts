import { Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Combobox as KitCombobox, makeComboboxFilter } from 'effect/ui/kit'
import { classes } from '../../lib/styles/combobox'

/** An option in `Combobox`, matching Lobe 6.31 `ComboboxOption`. */
export interface ComboboxOption {
  readonly value: string
  /** Item text; defaults to `value`. Also matched while searching. */
  readonly label?: string
  /** Extra text the search matches, e.g. pinyin, alias, or a code. */
  readonly keywords?: string
  readonly disabled?: boolean
}

/** Overrides the built-in English labels of `Combobox`, matching Lobe 6.31 `ComboboxTexts`. */
export interface ComboboxTexts {
  /** Shown when nothing matches the search. Defaults to `"No match found"`. */
  readonly empty?: string
  /** Trigger text without a value. Defaults to `"Search options"`. */
  readonly placeholder?: string
  /** Placeholder of the search input. Defaults to `"Search"`. */
  readonly search?: string
}

const OptionSchema = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
  keywords: Schema.optional(Schema.String),
  disabled: Schema.optional(Schema.Boolean),
})

const TextsSchema = Schema.Struct({
  empty: Schema.optional(Schema.String),
  placeholder: Schema.optional(Schema.String),
  search: Schema.optional(Schema.String),
})

const CoreProps = Schema.Struct({
  options: Schema.Array(OptionSchema),
  value: Schema.NullOr(Schema.String),
  open: Schema.optional(Schema.Boolean),
  disabled: Schema.optional(Schema.Boolean),
  readOnly: Schema.optional(Schema.Boolean),
  required: Schema.optional(Schema.Boolean),
  label: Schema.optional(Schema.String),
  ariaLabel: Schema.optional(Schema.String),
  placeholder: Schema.optional(Schema.String),
  texts: Schema.optional(TextsSchema),
  id: Schema.optional(Schema.String),
  name: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.String),
})

const CoreModel = Schema.Struct({
  open: Schema.Boolean,
  query: Schema.String,
})

const CoreMessage = UiSchema.TaggedEnum({
  SetOpen: { open: Schema.Boolean },
  SetQuery: { query: Schema.String },
  ResetQuery: {},
  Picked: { value: Schema.String },
})

const CoreEvents = UiSchema.TaggedEnum({
  Picked: { value: Schema.String, option: OptionSchema },
  OpenChanged: { open: Schema.Boolean },
})

// Lucide 1.x ChevronsUpDown, Search, and Check (ISC), the exact glyphs Lobe 6.31 draws.
const svgAttrs = (size: number) =>
  ({
    width: `${size}`,
    height: `${size}`,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  }) as const

const chevronsUpDown = <Msg>(h: Html.H<Msg>) =>
  h.svg
    .attrs(svgAttrs(14))
    .children(h.path.attr('d', 'm7 15 5 5 5-5'), h.path.attr('d', 'm7 9 5-5 5 5'))

const searchIcon = <Msg>(h: Html.H<Msg>) =>
  h.svg
    .class(classes.searchIcon)
    .attrs(svgAttrs(16))
    .children(
      h.path.attr('d', 'm21 21-4.34-4.34'),
      h.circle.attrs({ cx: '11', cy: '11', r: '8' }),
    )

const checkIcon = <Msg>(h: Html.H<Msg>) =>
  h.svg.attrs(svgAttrs(16)).children(h.path.attr('d', 'M20 6 9 17l-5-5'))

const ComboboxControl = Html.component({
  name: 'LobeCombobox',
  props: CoreProps,
  model: CoreModel,
  message: CoreMessage,
  events: CoreEvents,
}).make({
  init: ({ props }) => ({ open: props.open ?? false, query: '' }),
  onPropsChange: (next, prev) =>
    next.open === true && prev.open !== true ? CoreMessage.ResetQuery() : undefined,
  update: {
    SetOpen: ($, { open }) => {
      if ($.props.open !== undefined) {
        return $.emit(CoreEvents.OpenChanged({ open }))
      }
      return $.evolve(open ? { open: true, query: '' } : { open: false }).emit(
        CoreEvents.OpenChanged({ open }),
      )
    },
    SetQuery: ($, { query }) => ($.model.query === query ? $.model : $.evolve({ query })),
    ResetQuery: ($) => ($.model.query === '' ? $.model : $.evolve({ query: '' })),
    Picked: ($, { value }) => {
      const option = $.props.options.find((item) => item.value === value)
      if (!option || option.disabled === true) return $.model
      return $.emit(CoreEvents.Picked({ value: option.value, option }))
    },
  },
  view: (h, model) => {
    const props = h.props
    const disabled = props.disabled === true
    const isOpen = disabled ? false : (props.open ?? model.open)
    const placeholderText = props.placeholder ?? props.texts?.placeholder ?? 'Search options'
    const searchText = props.texts?.search ?? 'Search'
    const emptyText = props.texts?.empty ?? 'No match found'

    const resolvedValue =
      props.value !== null && props.options.some((item) => item.value === props.value)
        ? props.value
        : null

    const kitItems = props.options.map((item) => ({
      value: item.value,
      label: item.label,
      disabled: item.disabled,
    }))

    const query = model.query.trim()
    const filter = makeComboboxFilter(props.locale)
    const filteredItems =
      query === ''
        ? kitItems
        : kitItems.filter((_, index) => {
            const option = props.options[index]!
            return (
              filter.contains(option.label, query) ||
              filter.contains(option.value, query) ||
              (option.keywords !== undefined && filter.contains(option.keywords, query))
            )
          })

    return KitCombobox(h, {
      props: {
        open: isOpen,
        value: resolvedValue,
        inputValue: model.query,
        items: kitItems,
        filteredItems,
        filter: 'none',
        inputInPopup: true,
        autoHighlight: true,
        loopFocus: true,
        modal: false,
        side: 'bottom',
        align: 'start',
        sideOffset: 4,
        placeholder: placeholderText,
        disabled,
        readOnly: props.readOnly,
        required: props.required,
        id: props.id,
        name: props.name,
        locale: props.locale,
      },
      onEmit: {
        RequestedOpen: () => CoreMessage.SetOpen({ open: true }),
        RequestedClose: () => CoreMessage.SetOpen({ open: false }),
        Picked: ({ value }) => (typeof value === 'string' ? CoreMessage.Picked({ value }) : undefined),
        RequestedInputValue: ({ inputValue }) => CoreMessage.SetQuery({ query: inputValue }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      view: (combobox) => {
        const triggerBuilder =
          props.label === undefined && props.ariaLabel !== undefined
            ? h.button.class(classes.trigger).attr('aria-label', props.ariaLabel)
            : h.button.class(classes.trigger)

        const inputBuilder =
          props.label === undefined
            ? h.input
                .class(classes.searchInput)
                .attrs({ placeholder: searchText, 'aria-label': props.ariaLabel ?? searchText })
            : h.input.class(classes.searchInput).attr('placeholder', searchText)

        return h.div.class(classes.root).children(
          props.label !== undefined &&
            combobox.label(h.div.class(classes.label)).children(props.label),
          combobox
            .trigger(triggerBuilder)
            .children(
              combobox.value(
                h.span.class(combobox.placeholder ? classes.valuePlaceholder : classes.value),
              ),
              combobox.icon(h.span.class(classes.chevron)).children(chevronsUpDown(h)),
            ),
          combobox.positioner(h.div.class('lobe-combobox-positioner')).children(
            combobox.popup(h.div.class(classes.popup)).children(
              h.div.class(classes.command).children(
                h.div
                  .class(classes.searchWrap)
                  .children(
                    h.div.class(classes.search).children(searchIcon(h), combobox.input(inputBuilder)),
                  ),
                combobox
                  .empty(
                    h.div.class(
                      combobox.listEmpty ? classes.empty : 'lobe-combobox__empty-live',
                    ),
                  )
                  .children(emptyText),
                combobox.list(h.div.class(classes.list)).children(
                  !combobox.listEmpty &&
                    h.div.class(classes.group).children(
                      ...combobox.items.map((item) => {
                        const isSelected = combobox.selected === item.value
                        const isHighlighted = combobox.highlighted === item.value
                        const isDisabled = item.disabled === true
                        const itemClass = isDisabled
                          ? isHighlighted
                            ? classes.itemActiveDisabled
                            : classes.itemDisabled
                          : isHighlighted
                            ? classes.itemActive
                            : classes.item
                        return combobox
                          .item({ element: h.div.class(itemClass), value: item.value })
                          .children(
                            h.span.class(classes.truncate).children(item.label),
                            combobox
                              .itemIndicator({
                                element: h.span.class(isSelected ? classes.checkOn : classes.check),
                                value: item.value,
                                keepMounted: true,
                              })
                              ?.children(checkIcon(h)),
                          )
                      }),
                    ),
                ),
              ),
            ),
          ),
        )
      },
    })
  },
})

const normalize = (options: ReadonlyArray<string | ComboboxOption>) =>
  options.map((option) =>
    typeof option === 'string'
      ? { value: option, label: option }
      : {
          value: option.value,
          label: option.label ?? option.value,
          keywords: option.keywords,
          disabled: option.disabled,
        },
  )

/**
 * Lobe 6.31 `Combobox` built on Effect UI Kit `Combobox` (`inputInPopup`).
 *
 * The parent controls `value` (and optionally `open`). The popup hosts the search input,
 * filters against `label`, `value`, and `keywords`, handles IME composition safely, wraps
 * keyboard highlight navigation, and restores focus to the trigger on close.
 * Pass a distinct `key` when multiple comboboxes share a parent.
 */
export function Combobox<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly options: ReadonlyArray<string | ComboboxOption>
    /** Picked value (controlled); `null` or `undefined` shows the placeholder. */
    readonly value?: string | null
    /** Optional controlled open state of the popup. */
    readonly open?: boolean
    readonly disabled?: boolean
    readonly readOnly?: boolean
    readonly required?: boolean
    /** Field label above the trigger; names trigger, popup, search input, and listbox. */
    readonly label?: string
    /** Accessible name for the trigger when `label` is omitted. */
    readonly ariaLabel?: string
    /** Trigger text without a value; defaults to `texts.placeholder` or `"Search options"`. */
    readonly placeholder?: string
    /** Overrides built-in `empty`, `placeholder`, and `search` labels. */
    readonly texts?: ComboboxTexts
    readonly id?: string
    readonly name?: string
    /** Locale passed to Kit's text filter. */
    readonly locale?: string
    readonly onChange?: (value: string, option: ComboboxOption) => NoInfer<Msg>
    readonly onOpenChange?: (open: boolean) => NoInfer<Msg>
  },
) {
  const { onChange, onOpenChange } = options
  return ComboboxControl(h, {
    key: options.key,
    props: {
      options: normalize(options.options),
      value: options.value ?? null,
      open: options.open,
      disabled: options.disabled,
      readOnly: options.readOnly,
      required: options.required,
      label: options.label,
      ariaLabel: options.ariaLabel,
      placeholder: options.placeholder,
      texts: options.texts,
      id: options.id,
      name: options.name,
      locale: options.locale,
    },
    onEmit: {
      Picked: ({ value, option }) => onChange?.(value, option),
      OpenChanged: ({ open }) => onOpenChange?.(open),
    },
  })
}
