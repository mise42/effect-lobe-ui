import type { View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { ContextMenu, type ContextMenuParts } from 'effect/ui/kit'
import { classes as c } from '../../lib/styles/context-menu'
import { Icon, type IconNode } from '../actions/index'

type Action = {
  readonly key: string
  readonly label: string
  readonly desc?: string
  readonly extra?: string
  readonly icon?: IconNode
  readonly danger?: boolean
  readonly disabled?: boolean
  readonly closeOnClick?: boolean
}
export type ContextMenuCheckboxItem = Action & { readonly type: 'checkbox'; readonly checked: boolean }
export type ContextMenuSwitchItem = Action & { readonly type: 'switch'; readonly checked: boolean }
type Entry =
  | (Action & { readonly type?: 'item' })
  | ContextMenuCheckboxItem
  | ContextMenuSwitchItem
  | { readonly type: 'divider' }
export type ContextMenuItem =
  | Entry
  | {
      readonly type: 'group'
      readonly key: string
      readonly label: string
      readonly children: readonly Entry[]
    }

type Host = { readonly menu: ContextMenuParts; readonly triggerId: string | null }

/** Give each trigger a unique DOM id. A disabled area keeps the browser's context menu. */
export function ContextMenuTrigger<Msg>(
  h: Html.H<Msg>,
  host: Host,
  options: {
    readonly id: string
    readonly disabled?: boolean
    readonly className?: string
    readonly children: View.Input<Msg>
  },
) {
  const { id, disabled, className, children } = options
  const active = host.triggerId === id
  const area = h.div.class(`el-context-trigger ${className ?? ''}`).attrs({
    id,
    'data-contextmenu-trigger': id,
    'aria-haspopup': 'menu',
    'aria-expanded': active ? 'true' : undefined,
    'data-state': active ? 'open' : undefined,
    'aria-disabled': disabled ? 'true' : undefined,
  })
  if (disabled) return area.children(children)
  const trigger = host.menu.trigger(area)
  return (active ? host.menu.finalFocus(trigger) : trigger).children(children)
}

/** Item keys are unique across groups. The owner handles Picked and close separately. */
export function ContextMenuHost<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    /** Store the id from onOpen, clear it on close. Updating items keeps the anchor. */
    readonly triggerId: string | null
    readonly items: readonly ContextMenuItem[]
    readonly label: string
    readonly header?: View.Input<Msg>
    readonly footer?: View.Input<Msg>
    readonly onOpen: (id: string) => NoInfer<Msg>
    readonly onClose: NoInfer<Msg>
    readonly onPick: (key: string, checked?: boolean) => NoInfer<Msg>
    readonly view: (host: Host) => View.Input<Msg>
  },
) {
  const { items, triggerId, header, footer } = options
  const entries = items
    .flatMap((item) => (item.type === 'group' ? item.children : [item]))
    .filter((item) => item.type !== 'divider')
  const icons = entries.some((item) => item.icon)
  const hasIcon = (item: ContextMenuItem) => 'icon' in item && !!item.icon
  const rootIcons = items.some(hasIcon)
  const slots = header != null || footer != null
  return ContextMenu(h, {
    key: options.key,
    props: {
      open: triggerId !== null,
      sideOffset: 6,
      alignOffset: 0,
      items: entries.map((item) => ({
        value: item.key,
        label: item.label,
        disabled: item.disabled,
        checked: 'checked' in item && item.checked,
      })),
    },
    onEmit: {
      RequestedOpen: ({ triggerId }) => (triggerId === null ? undefined : options.onOpen(triggerId)),
      RequestedClose: () => options.onClose,
      Picked: ({ value, checked }) => options.onPick(value, checked),
      Highlighted: () => undefined,
      Settled: () => undefined,
    },
    view: (menu) => {
      const entry = (item: Entry, localIcons: boolean) => {
        if (item.type === 'divider') return menu.separator(h.div.class(c.separator))
        const { key, label, desc, extra, icon, closeOnClick } = item
        const part = { element: h.div.class(item.danger ? c.danger : c.item), value: key, closeOnClick }
        const row = 'checked' in item ? menu.checkboxItem(part) : menu.item(part)
        const tick =
          item.type === 'checkbox' &&
          item.checked &&
          Icon(h, { icon: [['path', { d: 'M20 6 9 17l-5-5' }]], size: 'small' })
        const text = h.span.class(c.label).children(label)
        return row.children(
          h.div
            .class(c.itemContent)
            .children(
              (icons || item.type === 'checkbox') &&
                h.span
                  .class(c.icon)
                  .children(
                    item.type === 'checkbox' && !localIcons ? tick : icon && Icon(h, { icon, size: 'small' }),
                  ),
              desc ? h.div.class(c.labelGroup).children(text, h.span.class(c.desc).children(desc)) : text,
              extra && h.span.class(c.extra).children(extra),
              localIcons && tick,
            ),
          item.type === 'switch' &&
            h.span
              .class(c.switchWrap)
              .attr('aria-hidden', 'true')
              .children(
                h.span
                  .class('lobe-checks-switch')
                  .attrs({ 'data-size': 'small', 'data-checked': item.checked ? '' : undefined })
                  .children(h.span.class('lobe-checks-switch-thumb')),
              ),
        )
      }
      const rows = items.map((item) => {
        if (item.type !== 'group') return entry(item, rootIcons)
        const groupIcons = item.children.some(hasIcon)
        return menu.group({ element: h.div, group: item.key }).children(
          menu.groupLabel({ element: h.div.class(c.groupLabel), group: item.key }).children(item.label),
          item.children.map((child) => entry(child, groupIcons)),
        )
      })
      return h.div.children(
        options.view({ menu, triggerId }),
        menu.positioner(h.div.class(`el-context-positioner ${c.positioner}`)).children(
          menu
            .popup(h.div.class(slots ? c.slots : c.popup))
            .attrs({
              'aria-label': options.label,
              'data-has-header': header != null ? '' : undefined,
              'data-has-footer': footer != null ? '' : undefined,
            })
            .children(
              header != null && h.div.class(c.header).children(header),
              slots ? h.div.class(c.slotViewport).children(rows) : rows,
              footer != null && h.div.class(c.footer).children(footer),
            ),
        ),
      )
    },
  })
}
