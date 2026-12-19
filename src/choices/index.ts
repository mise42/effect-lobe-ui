import { Schema } from 'effect'
import { type Component, UiSchema } from 'effect/ui'
import { Html, HtmlCommand } from 'effect/ui/html'
import { Combobox, Menu, Select as KitSelect, SelectItem, type SelectValue } from 'effect/ui/kit'
import { classes } from '../../lib/styles/controls'
import { classes as menuClasses } from '../../lib/styles/choices'
import { ActionIcon, Icon } from '../actions/index'

const choice = Schema.Union([
  SelectItem,
  Schema.Struct({
    label: Schema.String,
    disabled: Schema.optional(Schema.Boolean),
    options: Schema.Array(SelectItem),
  }),
])
type Choice = typeof choice.Type
type Parts = Component.Headless.Parts<typeof KitSelect> | Component.Headless.Parts<typeof Combobox>

const triggerRef = Html.ref('ChoiceTrigger', 'button')
const makeSelect = <V extends string | readonly string[]>(
  schema: Schema.Codec<V, V>,
  empty: V,
  normalize: (value: SelectValue) => V,
) => {
  const events = UiSchema.TaggedEnum({ Picked: { value: schema } })
  const selectMessage = UiSchema.TaggedEnum({
    SetOpen: { open: Schema.Boolean },
    Search: { query: Schema.String },
    Pick: { value: schema },
    Clear: {},
    Focused: {},
  })
  const multiple = typeof empty !== 'string'
  return (label: string, initialItems: readonly Choice[] = [], initialValue: V = empty) =>
    Html.component({
      name: multiple ? 'ChoiceMultipleSelect' : 'ChoiceSelect',
      props: Schema.Struct({
        items: Schema.optional(Schema.Array(choice)),
        value: Schema.optional(schema),
        showSearch: Schema.optional(Schema.Boolean),
        placeholder: Schema.optional(Schema.String),
        allowClear: Schema.optional(Schema.Boolean),
        loading: Schema.optional(Schema.Boolean),
        required: Schema.optional(Schema.Boolean),
        disabled: Schema.optional(Schema.Boolean),
        name: Schema.optional(Schema.String),
      }),
      model: Schema.Struct({ open: Schema.Boolean, query: Schema.String, value: schema }),
      message: selectMessage,
      events,
    }).make({
      init: () => ({ open: false, query: '', value: initialValue }),
      update: {
        SetOpen: ($, { open }) => $.evolve({ open, query: '' }),
        Search: ($, { query }) => $.evolve({ query }),
        Pick: ($, { value }) => $.set({ ...$.model, value }).emit(events.Picked({ value })),
        Clear: ($) =>
          $.set({ value: empty, open: false, query: '' })
            .emit(events.Picked({ value: empty }))
            .run(HtmlCommand.focus(triggerRef, () => selectMessage.Focused())),
        Focused: ($) => $.model,
      },
      view: (h, { open, value, query }) => {
        const options = h.props.items ?? initialItems
        const items = options.flatMap((option) =>
          'options' in option
            ? option.options.map((item) => (option.disabled ? { ...item, disabled: true } : item))
            : [option],
        )
        const selected = h.props.value ?? value
        const { placeholder, required, disabled, name, loading, allowClear } = h.props
        const clearable = allowClear && selected.length > 0 && !disabled
        const props = {
          open,
          multiple,
          value: selected,
          placeholder,
          required,
          disabled,
          name,
          items,
          modal: false,
          align: 'start' as const,
          sideOffset: 6,
        }
        const onEmit = {
          RequestedOpen: () => selectMessage.SetOpen({ open: true }),
          RequestedClose: () => selectMessage.SetOpen({ open: false }),
          Picked: ({ value }: { value: SelectValue }) => selectMessage.Pick({ value: normalize(value) }),
          Settled: () => undefined,
        }
        const term = h.props.showSearch ? query.trim().toLowerCase() : ''
        const matches = (item: SelectItem) => !term || item.label.toLowerCase().includes(term)
        const view = (select: Parts) => {
          const row = ({ value, label }: SelectItem) =>
            select
              .item({ element: h.div.class('choice-item'), value })
              .children(
                'itemText' in select ? select.itemText(h.div).children(label) : label,
                select.itemIndicator({ element: h.span.class('choice-check'), value })?.children('✓'),
              )
          const rows = options.map((option, index) => {
            if (!('options' in option)) return matches(option) && row(option)
            const visible = option.options.filter(matches)
            const group = String(index)
            return (
              visible.length > 0 &&
              select
                .group({ element: h.div, group })
                .children(
                  select
                    .groupLabel({ element: h.div.class(menuClasses.groupLabel), group })
                    .children(option.label),
                  visible.map(row),
                )
            )
          })
          return h.div.class('choice-root choice-field').children(
            select
              .trigger(
                h.button
                  .ref(triggerRef)
                  .class('choice-trigger choice-select')
                  .attrs({
                    'aria-label': label,
                    'aria-busy': loading ? 'true' : undefined,
                    'data-clearable': clearable ? '' : undefined,
                  }),
              )
              .children(
                select.value(h.span.class('choice-value')),
                loading
                  ? select.icon(h.span.class('choice-loader')).children(
                      Icon(h, {
                        icon: [['path', { d: 'M21 12a9 9 0 1 1-6.219-8.56' }]],
                        size: 'small',
                        spin: true,
                      }),
                    )
                  : select.icon(h.span.class('choice-chevron')),
              ),
            clearable
              ? h.button
                  .class('choice-clear')
                  .attrs({ type: 'button', 'aria-label': `Clear ${label}` })
                  .on('click', selectMessage.Clear())
                  .children(Icon(h, { size: 'small', icon: [['path', { d: 'M6 6l12 12M6 18L18 6' }]] }))
              : null,
            select
              .positioner(h.div.class('choice-positioner'))
              .children(
                select
                  .popup(h.div.class('choice-popup'))
                  .children(
                    'input' in select
                      ? [
                          select.input(
                            h.input.class('choice-search').attrs({ 'aria-label': label, placeholder }),
                          ),
                          select
                            .empty(h.div.class('choice-empty'))
                            .children(select.listEmpty ? 'No data' : ''),
                          select.list(h.div).children(rows),
                        ]
                      : rows,
                  ),
              ),
          )
        }
        return h.props.showSearch
          ? Combobox(h, {
              props: {
                ...props,
                inputInPopup: true,
                autoHighlight: true,
                inputValue: query,
                filteredItems: items.filter(matches),
                filter: 'none',
              },
              onEmit: {
                ...onEmit,
                // Firefox delivers the opening Enter keyup to the newly focused search input.
                RequestedClose: ({ reason }) => (reason === 'none' ? undefined : onEmit.RequestedClose()),
                RequestedInputValue: ({ inputValue }) => selectMessage.Search({ query: inputValue }),
                Highlighted: () => undefined,
              },
              view,
            })
          : KitSelect(h, { props: { ...props, alignItemWithTrigger: false }, onEmit, view })
      },
    })
}

/** Single selection clears to ''. Select.multiple uses arrays for initial, controlled and Picked values. */
export const Select = Object.assign(
  makeSelect<string>(Schema.String, '', (value) => (typeof value === 'string' ? value : '')),
  {
    multiple: makeSelect<readonly string[]>(Schema.Array(Schema.String), [], (value) =>
      typeof value === 'string' ? [] : (value ?? []),
    ),
  },
)

const pick = { value: Schema.String, checked: Schema.optional(Schema.Boolean) }
const events = UiSchema.TaggedEnum({ Picked: pick })
const message = UiSchema.TaggedEnum({ SetOpen: { open: Schema.Boolean }, Pick: pick })

const iconNode = Schema.Array(
  Schema.Tuple([Schema.String, Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Number]))]),
)
const action = {
  label: Schema.String,
  value: Schema.String,
  desc: Schema.optional(Schema.String),
  extra: Schema.optional(Schema.String),
  closeOnClick: Schema.optional(Schema.Boolean),
  danger: Schema.optional(Schema.Boolean),
  disabled: Schema.optional(Schema.Boolean),
  icon: Schema.optional(iconNode),
}
const menuItem = Schema.Union([
  Schema.Struct({ ...action, type: Schema.optional(Schema.Literal('item')) }),
  Schema.Struct({ ...action, type: Schema.Literal('checkbox'), checked: Schema.Boolean }),
  Schema.Struct({ type: Schema.Literal('divider') }),
])

/** Supply non-interactive trigger content, header and footer via slots. Apply Picked.checked to controlled checkboxes. */
export const DropdownMenu = (label: string, initialItems: readonly (typeof menuItem.Type)[] = []) =>
  Html.component({
    name: 'ChoiceDropdownMenu',
    slots: ['trigger', 'header', 'footer'],
    props: Schema.Struct({
      items: Schema.optional(Schema.Array(menuItem)),
      placement: Schema.optional(Schema.Literals(['bottomLeft', 'bottomRight'])),
      triggerIcon: Schema.optional(iconNode),
    }),
    model: Schema.Struct({ open: Schema.Boolean }),
    message,
    events,
  }).make({
    init: () => ({ open: false }),
    update: {
      SetOpen: ($, { open }) => $.evolve({ open }),
      Pick: ($, { value, checked }) => $.emit(events.Picked({ value, checked })),
    },
    view: (h, { open }) => {
      const entries = h.props.items ?? initialItems
      const items = entries.filter((item) => item.type !== 'divider')
      const reserveIcon = items.some((item) => item.icon || item.type === 'checkbox')
      return Menu(h, {
        props: { open, items, align: h.props.placement === 'bottomRight' ? 'end' : 'start', sideOffset: 6 },
        onEmit: {
          RequestedOpen: () => message.SetOpen({ open: true }),
          RequestedClose: () => message.SetOpen({ open: false }),
          Picked: ({ value, checked }) => message.Pick({ value, checked }),
          Settled: () => undefined,
          Highlighted: () => undefined,
          RequestedQuery: () => undefined,
        },
        view: (menu) =>
          h.div.class('choice-root').children(
            h.props.triggerIcon
              ? menu.trigger({ element: ActionIcon(h, { label, icon: h.props.triggerIcon }) })
              : menu
                  .trigger({
                    element: h.button.class(classes.buttonVariants.default).attr('aria-label', label),
                  })
                  .children(h.span.class('choice-custom').children(h.slots.trigger), h.span(label)),
            menu.positioner(h.div.class('choice-positioner')).children(
              menu.popup(h.div.class('choice-popup')).children(
                h.div.class(`choice-slot ${menuClasses.header}`).children(h.slots.header),
                h.div.class(menuClasses.slotViewport).children(
                  entries.map((item) => {
                    if (item.type === 'divider') return menu.separator(h.div.class(menuClasses.separator))
                    const { label, value, danger, icon, closeOnClick, desc, extra } = item
                    const part = {
                      element: h.div.class(danger ? menuClasses.danger : menuClasses.item),
                      value,
                      closeOnClick,
                    }
                    const checkbox = item.type === 'checkbox'
                    const tick =
                      checkbox &&
                      menu
                        .checkboxItemIndicator({ element: h.span.attr('aria-hidden', 'true'), value })
                        ?.children('✓')
                    const text = h.span.class(menuClasses.label).children(label)
                    return (checkbox ? menu.checkboxItem(part) : menu.item(part)).children(
                      h.span.class(menuClasses.itemContent).children(
                        reserveIcon
                          ? h.span
                              .class(menuClasses.icon)
                              .attr('aria-hidden', 'true')
                              .children(icon ? Icon(h, { icon }) : tick)
                          : null,
                        desc
                          ? h.span
                              .class(menuClasses.labelGroup)
                              .children(text, h.span.class(menuClasses.desc).children(desc))
                          : text,
                        extra && h.span.class(menuClasses.extra).children(extra),
                        icon && tick,
                      ),
                    )
                  }),
                ),
                h.div.class(`choice-slot ${menuClasses.footer}`).children(h.slots.footer),
              ),
            ),
          ),
      })
    },
  })
