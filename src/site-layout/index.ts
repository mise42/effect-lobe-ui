import { Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Drawer } from 'effect/ui/kit'
import { classes } from '../../lib/styles/site-layout'
import { Icon, type IconNode, type IconSize } from '../actions/index'
import { Flexbox, type FlexboxOptions } from '../layout/index'

const css = (size: string | number) => (typeof size === 'number' ? `${size}px` : size)

export interface GridOptions extends FlexboxOptions {
  readonly maxItemWidth?: string | number
  readonly rows?: number
}

/** `rows` caps the number of columns, as in Lobe's auto-fill grid. */
export function Grid<B extends Parameters<typeof Flexbox>[0]>(element: B, options: GridOptions = {}): B {
  const { gap = '1em', maxItemWidth = 240, rows = 3, style, ...flex } = options
  return Flexbox(element.class('lobe-grid', classes.grid), {
    ...flex,
    gap,
    style: {
      '--grid-gap': css(gap),
      '--grid-max-item-width': css(maxItemWidth),
      '--grid-rows': String(rows),
      ...style,
    },
  })
}

export interface HeaderOptions<Msg> extends FlexboxOptions {
  readonly className?: string
  readonly logo?: View.Input<Msg>
  readonly logoClassName?: string
  readonly logoStyle?: Html.Style
  readonly nav?: View.Input<Msg>
  readonly children?: View.Input<Msg>
  readonly navClassName?: string
  readonly navStyle?: Html.Style
  readonly actions?: View.Input<Msg>
  readonly actionsClassName?: string
  readonly actionsStyle?: Html.Style
}

export function Header<Msg>(h: Html.H<Msg>, options: HeaderOptions<Msg> = {}) {
  const {
    logo,
    logoClassName,
    logoStyle,
    nav,
    navClassName,
    navStyle,
    children,
    actions,
    actionsClassName,
    actionsStyle,
    className,
    ...flex
  } = options
  return Flexbox(h.section.class('lobe-header el-site-header', classes.header, className), {
    horizontal: true,
    align: 'center',
    distribution: 'space-between',
    width: 'auto',
    ...flex,
  }).children(
    Flexbox(h.div.class('lobe-header__logo', classes.logo, logoClassName), {
      horizontal: true,
      style: logoStyle,
    }).children(logo),
    Flexbox(h.div.class('lobe-header__nav', classes.nav, navClassName), { style: navStyle }).children(
      nav,
      children,
    ),
    Flexbox(h.div.class('lobe-header__actions', classes.actions, actionsClassName), {
      horizontal: true,
      flex: 1,
      justify: 'space-between',
      style: actionsStyle,
    }).children(h.div, Flexbox(h.div, { horizontal: true, align: 'center', gap: 8 }).children(actions)),
  )
}

type Key = string | number | bigint
export type BurgerItem<Msg, K extends Key = Key> =
  | { readonly type: 'divider'; readonly key?: K }
  | {
      readonly type?: undefined
      readonly key: K
      readonly label: View.Input<Msg>
      readonly description?: View.Input<Msg>
      readonly children?: View.Input<Msg>
      readonly icon?: IconNode
      readonly avatar?: View.Input<Msg>
      readonly marker?: View.Input<Msg>
      readonly markerSize?: number
      readonly extra?: View.Input<Msg>
      readonly value?: View.Input<Msg>
      readonly actions?: View.Input<Msg>
      readonly showAction?: boolean
      readonly className?: string
      readonly style?: Html.Style
      readonly href?: string
      readonly disabled?: boolean
      readonly danger?: boolean
      readonly onClick?: Msg
    }

export interface BurgerOptions<Msg, K extends Key = Key> {
  readonly key?: string
  readonly items: ReadonlyArray<BurgerItem<Msg, K>>
  readonly opened: boolean
  readonly onOpenChange: (opened: boolean) => Msg
  readonly activeKey?: K | null
  readonly onSelect?: (key: K) => Msg
  readonly fullscreen?: boolean
  readonly footer?: View.Input<Msg>
  readonly headerHeight?: number
  readonly size?: IconSize & { readonly blockSize?: string | number; readonly borderRadius?: string | number }
  readonly variant?: 'borderless' | 'filled' | 'outlined'
  readonly className?: string
  readonly style?: Html.Style
  readonly openLabel?: string
  readonly closeLabel?: string
}

// A single activation sends the item, selection and close messages in that order.
const Pick = UiSchema.TaggedEnum({ Picked: { index: Schema.Number } })
const Events = UiSchema.TaggedEnum({
  Clicked: { index: Schema.Number },
  Selected: { index: Schema.Number },
  Closed: {},
})
const MenuRows = Html.component({
  name: 'BurgerRows',
  model: Schema.Struct({}),
  message: Pick,
  events: Events,
}).make({
  init: () => ({}),
  update: {
    Picked: ($, { index }) => $.emit(Events.Clicked({ index }), Events.Selected({ index }), Events.Closed()),
  },
  parts: (p) => ({
    button: p.part('button', (b, index: number) => b.on('click', Pick.Picked({ index }))),
    link: p.part('a', (a, index: number) => a.on('click', Pick.Picked({ index }))),
  }),
})

const menu: IconNode = [['path', { d: 'M4 5h16M4 12h16M4 19h16' }]]
const cross: IconNode = [['path', { d: 'M18 6 6 18M6 6l12 12' }]]

export function Burger<Msg, K extends Key>(h: Html.H<Msg>, options: BurgerOptions<Msg, K>) {
  const {
    items,
    opened,
    onOpenChange,
    fullscreen = false,
    headerHeight = 64,
    size = 'middle',
    openLabel = 'Open menu',
    closeLabel = 'Close menu',
  } = options
  const preset = typeof size === 'string' ? size : 'middle'
  const block =
    typeof size === 'number' ? size * 1.8 : typeof size === 'object' ? (size.blockSize ?? 36) : undefined
  const radius =
    typeof size === 'number'
      ? Math.floor((size * 1.8) / 6)
      : typeof size === 'object'
        ? (size.borderRadius ?? 6)
        : undefined
  const toggle = (inside: boolean) => {
    const variant = inside ? 'borderless' : (options.variant ?? 'borderless')
    const look = (variant + preset) as keyof typeof classes.toggles
    return h.button
      .class(
        'lobe-button lobe-action-icon',
        classes.toggles[look],
        !inside && 'lobe-burger',
        !inside && options.className,
      )
      .attrs({
        type: 'button',
        'aria-label': inside || opened ? closeLabel : openLabel,
        'data-size': typeof size === 'object' ? undefined : String(size),
        'data-variant': variant,
      })
      .style({
        width: block === undefined ? undefined : css(block),
        height: block === undefined ? undefined : css(block),
        borderRadius: radius === undefined ? undefined : css(radius),
        ...(!inside && options.style),
      })
  }
  const rows = MenuRows(h, {
    onEmit: {
      Clicked: ({ index }) => {
        const item = items[index]
        return item.type !== 'divider' ? item.onClick : undefined
      },
      Selected: ({ index }) => {
        const item = items[index]
        return item.type !== 'divider' ? options.onSelect?.(item.key) : undefined
      },
      Closed: () => onOpenChange(false),
    },
    view: (parts) =>
      h.ul
        .class('lobe-list', classes.list)
        .attrs({
          role: 'list',
          'data-selectable': '',
          'data-direction': 'vertical',
          'data-variant': 'borderless',
        })
        .children(
          ...items.map((item, index) => {
            if (item.type === 'divider')
              return (
                !fullscreen && h.li.class('lobe-list__divider', classes.divider).attr('role', 'separator')
              )
            const { disabled = false, danger = false, markerSize, href } = item
            const active = item.key === options.activeKey
            const link = href && !disabled
            const state = active ? (link ? 'active' : 'current') : 'idle'
            const look = `${fullscreen}-${state}-${danger}-${disabled}` as keyof typeof classes.rows
            const leading =
              item.avatar ?? (!fullscreen && item.icon ? Icon(h, { icon: item.icon, size: 16 }) : item.marker)
            const extra = item.extra ?? item.value
            const width = markerSize === undefined ? undefined : css(markerSize)
            const control = link
              ? parts.link(h.a.class('lobe-a').attr('href', href), index)
              : disabled
                ? h.button
                : parts.button(h.button, index)
            return h.li.class('lobe-list__row', classes.item).children(
              control
                .class('lobe-list__item', classes.rows[look], item.className)
                .attrs({
                  type: link ? undefined : 'button',
                  'aria-current': active ? (link ? 'page' : 'true') : undefined,
                  'aria-disabled': disabled ? 'true' : undefined,
                  'data-disabled': disabled ? '' : undefined,
                  'data-active': active ? '' : undefined,
                  'data-danger': danger ? '' : undefined,
                })
                .style(item.style ?? {})
                .children(
                  leading != null &&
                    h.span
                      .class('lobe-list__marker', classes.marker)
                      .attr('aria-hidden', 'true')
                      .style({ minWidth: width, maxWidth: width })
                      .children(leading),
                  h.span
                    .class('lobe-list__body', classes.body)
                    .children(
                      h.span.class('lobe-list-label lobe-list__label', classes.label).children(item.label),
                      item.description != null &&
                        h.span
                          .class('lobe-list__description', classes.description)
                          .children(item.description),
                      item.children != null &&
                        h.span.class('lobe-list__children', classes.children).children(item.children),
                    ),
                  extra != null && h.span.class('lobe-list__extra', classes.extra).children(extra),
                ),
              item.actions != null &&
                h.span
                  .class('lobe-list__actions', item.showAction ? classes.showActions : classes.itemActions)
                  .children(item.actions),
            )
          }),
        ),
  })
  return Drawer(h, {
    key: options.key,
    props: { open: opened, modal: true, swipeDirection: 'up' },
    onEmit: {
      RequestedOpen: () => onOpenChange(true),
      RequestedClose: () => onOpenChange(false),
      Settled: () => undefined,
      Snapped: () => undefined,
    },
    view: (drawer) =>
      h.div.class('lobe-drawer-root').children(
        drawer.trigger(toggle(false)).children(Icon(h, { icon: opened ? cross : menu, size })),
        drawer.portal(h.div)?.children(
          drawer.backdrop(h.div.class('lobe-drawer-backdrop')),
          drawer.viewport(h.div.class('lobe-drawer-viewport').attr('data-placement', 'top')).children(
            drawer
              .initialFocus(drawer.popup(h.div.class('lobe-drawer-panel')))
              .attrs({ 'data-placement': 'top', 'data-mask': '', 'aria-label': openLabel })
              .style({
                marginBlockStart: fullscreen ? undefined : css(headerHeight),
                height: fullscreen ? '100dvh' : `calc(100dvh - ${headerHeight}px)`,
              })
              .children(
                !fullscreen &&
                  h.div
                    .class('lobe-drawer__extra', classes.floating)
                    .children(
                      drawer
                        .close(
                          h.button.class('lobe-drawer__close', classes.close).attr('aria-label', closeLabel),
                        )
                        .children(Icon(h, { icon: cross, size: 16 })),
                    ),
                drawer.content(h.div.class('lobe-drawer-content')).children(
                  h.div.class('lobe-drawer-body el-burger-body').children(
                    fullscreen &&
                      h.div
                        .class('lobe-burger__header', classes.fullHeader)
                        .style({ height: css(headerHeight) })
                        .children(drawer.close(toggle(true)).children(Icon(h, { icon: cross, size }))),
                    rows,
                    fullscreen &&
                      options.footer &&
                      h.div.class('lobe-burger__footer', classes.footer).children(options.footer),
                  ),
                ),
              ),
          ),
        ),
      ),
  })
}
