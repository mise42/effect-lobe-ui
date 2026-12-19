// Adapted from Lobe UI 6.31 dashboard (MIT, see LICENSE.lobe-ui).
import { Effect, Queue, Schema, Stream } from 'effect'
import { Component, Mount, UiSchema, View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { classes } from '../../lib/styles/console'
import { Icon, type IconNode } from '../actions/index'
import { Button } from '../controls/index'
import { Flexbox, Text } from '../layout/index'
import { Skeleton, Spin } from '../loading/index'
import { Drawer } from '../overlays/index'

const { auth: a, shell: s, nav: n } = classes
type Styled = { readonly className?: string; readonly style?: string }
export type AuthLayoutProps<M> = Styled & {
  readonly background?: View.Input<M>
  readonly variant?: 'default' | 'elevated'
  readonly loading?: boolean
  readonly card?: boolean
  readonly brand?: View.Input<M>
  readonly tools?: View.Input<M>
  readonly logo?: View.Input<M>
  readonly title?: View.Input<M>
  readonly description?: View.Input<M>
  readonly alert?: View.Input<M>
  readonly aside?: View.Input<M>
  readonly footer?: View.Input<M>
  readonly children?: View.Input<M>
}

export function AuthLayout<M>(h: Html.H<M>, p: AuthLayoutProps<M>) {
  const { background = 'plain', variant = 'default', title, description, logo } = p
  const split = Number(!!p.aside)
  return h.div
    .class('el-auth', background === 'grid' ? a.grid : a.page, p.className)
    .attrs({
      'data-auth-layout': '',
      'data-background': typeof background === 'string' ? background : undefined,
      'data-variant': variant,
      'data-split': String(!!split),
      'data-loading': String(!!p.loading),
      style: p.style,
    })
    .children(
      typeof background !== 'string' && h.div.class(a.backdrop).children(background),
      h.header.class(a.header).children(p.brand, p.tools && h.div.class(a.tools).children(p.tools)),
      h.main.class(a.main).children(
        p.card === false
          ? p.children
          : h.div
              .class(a.card[split][Number(variant === 'elevated')])
              .attr('data-auth-card', '')
              .children(
                h.div.class(a.frame[split]).children(
                  h.div.class(a.form[split]).children(
                    (logo || title || description) &&
                      Flexbox(h.div, { gap: 8, direction: 'vertical' }).children(
                        logo && h.div.class(a.logo).children(logo),
                        typeof title === 'string'
                          ? Text(h.h1.class('el-auth-title'), { weight: 'bold' }).children(title)
                          : title && h.div.class(a.titleNode).children(title),
                        description && Text(h.span, { type: 'secondary' }).children(description),
                      ),
                    p.alert,
                    p.loading
                      ? Flexbox(h.div, { gap: 12, direction: 'vertical' })
                          .attr('aria-hidden', 'true')
                          .children(
                            Array.from({ length: 3 }, () =>
                              Skeleton(h, { height: 36, radius: 8, width: '100%' }),
                            ),
                          )
                      : p.children,
                    p.footer && h.div.class(a.footer, 'lobe-auth-layout-footer').children(p.footer),
                  ),
                  p.aside && h.div.class(a.aside).children(p.aside),
                ),
              ),
      ),
    )
}
const glyph = (d: string): IconNode => [['path', { d }]]

export interface ConsoleLinkProps<M> {
  readonly href: string
  readonly external?: boolean
  readonly active: boolean
  readonly element: ReturnType<Html.H<M>['a']['class']>
  readonly children: View.Input<M>
}
type Links<M> = {
  readonly renderLink?: (link: ConsoleLinkProps<M>) => View.Input<M>
  readonly onNavigate?: (href: string) => NoInfer<M>
}
function link<M>(p: Links<M>, props: ConsoleLinkProps<M>) {
  const { element, external, href, children } = props
  if (p.renderLink) return p.renderLink(props)
  const navigate = p.onNavigate
  return (
    !external && navigate
      ? element.on(
          'click',
          (e: Html.PointerPayload) => (e.ctrl || e.meta || e.shift || e.alt ? undefined : navigate(href)),
          { preventDefault: true },
        )
      : element
  ).children(children)
}
export function ConsoleBrand<M>(
  h: Html.H<M>,
  p: Links<M> & {
    readonly logo: View.Input<M>
    readonly title?: View.Input<M>
    readonly label?: string
    readonly href?: string
    readonly className?: string
  },
) {
  const href = p.href ?? '/'
  const mark = h.span.class(s.brandMark).children(p.logo)
  return link(p, {
    href,
    active: false,
    element: h.a
      .class(s.brandAnchor, p.className)
      .attrs({ href, 'aria-label': p.label ?? (typeof p.title === 'string' ? p.title : 'Home') }),
    children: p.title
      ? h.span.class(s.brandLockup).children(mark, h.span.class(s.brandName).children(p.title))
      : mark,
  })
}

export interface ConsoleNavItem {
  readonly href: string
  readonly label: string
  readonly end?: boolean
  readonly external?: boolean
  readonly icon?: IconNode
  readonly badge?: number
}
export interface ConsoleNavGroup {
  readonly key: string
  readonly label: string
  readonly icon?: IconNode
  readonly href?: string
  readonly defaultExpanded?: boolean
  readonly items?: readonly ConsoleNavItem[]
  readonly groups?: readonly ConsoleNavGroup[]
}
export type ConsoleNavProps<M> = Links<M> & {
  readonly pathname: string
  readonly items?: readonly ConsoleNavItem[]
  readonly groups?: readonly ConsoleNavGroup[]
  readonly defaultExpanded?: 'all' | 'active'
  readonly collapsed?: boolean
  readonly label?: string
  readonly className?: string
}
const flag = Schema.optional(Schema.Boolean)
const text = Schema.optional(Schema.String)
const Fold = UiSchema.TaggedEnum({ Toggle: {}, Reveal: {} })
const Group = Html.component({
  name: 'ConsoleNavGroup',
  slots: ['label', 'body'],
  props: Schema.Struct({
    pathname: Schema.String,
    active: Schema.Boolean,
    initial: Schema.Boolean,
    header: Schema.String,
    nested: Schema.Boolean,
  }),
  model: Schema.Struct({ override: flag }),
  message: Fold,
}).make({
  init: () => ({ override: undefined }),
  onPropsChange: (p, prev) => (p.active && p.pathname !== prev.pathname ? Fold.Reveal() : undefined),
  update: {
    Reveal: ($) => $.evolve({ override: undefined }),
    Toggle: ($) => $.evolve({ override: !($.model.override ?? ($.props.active || $.props.initial)) }),
  },
  view: (h, m) => {
    const open = m.override ?? (h.props.active || h.props.initial)
    const id = h.id('panel')
    return h.div.style({ display: 'contents' }).children(
      h.button
        .class(h.props.header)
        .attrs({
          type: 'button',
          'aria-expanded': open ? 'true' : 'false',
          'aria-controls': id,
          'data-active': String(h.props.active),
        })
        .on('click', Fold.Toggle())
        .children(
          h.slots.label,
          Icon(h, {
            icon: glyph('m6 9 6 6 6-6'),
            size: h.props.nested ? 10 : 14,
            className: open ? n.chevron : n.arrow,
          }),
        ),
      h.div
        .class(open ? n.groupPanel : n.folded)
        .attrs({ id, 'aria-hidden': open ? 'false' : 'true', inert: open ? undefined : '' })
        .children(h.div.class(n.groupItems).children(h.slots.body)),
    )
  },
})
function collect(groups: readonly ConsoleNavGroup[]): ConsoleNavItem[] {
  return groups.flatMap((g) => [...(g.items ?? []), ...collect(g.groups ?? [])])
}
const reveal = Mount.make(
  'ConsoleNav.Reveal',
  { args: { pathname: Schema.String, collapsed: Schema.Boolean } },
  (node: HTMLElement, _, changes) =>
    Effect.gen(function* () {
      const scroll = () => {
        const current = node.querySelector<HTMLElement>('[aria-current=page]')
        if (!current) return
        const rect = current.getBoundingClientRect(),
          box = node.getBoundingClientRect()
        if (rect.top < box.top || rect.bottom > box.bottom)
          node.scrollTop += rect.top - box.top - (box.height - rect.height) / 2
      }
      scroll()
      node.addEventListener('transitionend', scroll)
      yield* Effect.addFinalizer(() => Effect.sync(() => node.removeEventListener('transitionend', scroll)))
      yield* Stream.runForEach(changes, () => Effect.sync(scroll))
      return Component.noop
    }).pipe(Effect.scoped),
)
export function ConsoleNav<M>(h: Html.H<M>, p: ConsoleNavProps<M>) {
  const { pathname, items = [], groups = [], collapsed = false } = p
  const activeHref = [...items, ...collect(groups)]
    .filter((i) => pathname === i.href || (!i.end && i.href !== '/' && pathname.startsWith(i.href + '/')))
    .sort((x, y) => y.href.length - x.href.length)[0]?.href
  const inBranch = (g: ConsoleNavGroup): boolean =>
    g.href === pathname || !!g.items?.some((i) => i.href === activeHref) || !!g.groups?.some(inBranch)
  const row = (i: ConsoleNavItem, indent: number, name: string, active = i.href === activeHref) => {
    if (collapsed && !i.icon) return null
    const depth = collapsed ? 0 : Math.max(0, indent - Number(!!i.icon))
    return link(p, {
      href: i.href,
      active,
      external: i.external,
      element: h.a.class(n.rows[Number(active)][Math.min(2, depth)].item).attrs({
        href: i.href,
        'aria-current': active ? 'page' : undefined,
        'aria-label': collapsed ? name : undefined,
        title: collapsed ? name : i.label,
        'data-indent': String(depth),
        'data-active': String(active),
        'data-collapsed': String(collapsed),
        target: i.external ? '_blank' : undefined,
        rel: i.external ? 'noreferrer' : undefined,
      }),
      children: [
        i.icon && Icon(h, { icon: i.icon, size: 18, className: n.navIcon }),
        !collapsed && h.span.class(n.label).children(i.label),
        !!i.badge &&
          (collapsed
            ? h.span.class(n.railDot).attr('aria-hidden', 'true')
            : h.span.class(n.badge).children(String(i.badge))),
      ],
    })
  }
  const group = (g: ConsoleNavGroup, indent: number, nested: boolean): View.Input<M> => {
    const active = inBranch(g)
    if (collapsed && !nested && g.icon) {
      const first = collect([g])[0]
      const href = g.href ?? first?.href
      return href
        ? row({ href, label: g.label, icon: g.icon, external: !g.href && first.external }, 0, g.label, active)
        : null
    }
    const depth = indent + Number(!!g.icon)
    const body = h.div
      .style({ display: 'contents' })
      .children(
        ...(g.items ?? []).map((i) => row(i, depth, `${g.label} / ${i.label}`)),
        ...(g.groups ?? []).map((child) => group(child, depth, true)),
      )
    if (collapsed) return body
    const label = h.span.class(nested ? n.small : n.label).children(g.label)
    const slots = {
      label: View.toNode<M, never>(
        h.span.style({ display: 'contents' }).children(g.icon && Icon(h, { icon: g.icon, size: 16 }), label),
      ),
      body: View.toNode<M, never>(body),
    }
    return h.div.class(n.group[nested ? 2 : Number(!!g.icon)]).children(
      Group<M, never, typeof slots>(h, {
        key: g.key,
        slots,
        props: {
          pathname,
          active,
          nested,
          initial: g.defaultExpanded ?? p.defaultExpanded !== 'active',
          header: n.rows[Number(active)][Math.min(indent, 2)].header[Number(nested)][Number(!!g.icon)],
        },
      }),
    )
  }
  return h.nav
    .class('el-console-nav', n.nav, p.className)
    .attrs({ 'aria-label': p.label ?? 'Primary', 'data-collapsed': String(collapsed) })
    .onMount(reveal({ pathname, collapsed }))
    .children(
      items.some((i) => !collapsed || i.icon) &&
        h.div.class(groups.length ? n.top : n.topItems).children(...items.map((i) => row(i, 0, i.label))),
      ...groups.map((g) => group(g, 0, false)),
    )
}

function loadingNav<M>(h: Html.H<M>) {
  const bar = (i: number) => Skeleton(h, { height: 14, radius: 4, width: 56 + (i % 3) * 20 })
  return h.div
    .class(n.nav, 'el-console-nav')
    .attrs({ 'aria-hidden': 'true', 'data-console-nav-skeleton': '' })
    .children(
      h.div.class(n.placeholder).children(Skeleton(h, { width: 16, height: 16, radius: 4 }), bar(0)),
      [3, 6, 4, 3].map((length, i) =>
        h.div.class(n.skeletonGroup).children(
          h.div.class(n.heading).children(Skeleton(h, { width: 64 + (i % 2) * 16, height: 12, radius: 4 })),
          Array.from({ length }, (_, j) => h.div.class(n.sub).children(bar(i + j))),
        ),
      ),
    )
}
function loadingFooter<M>(h: Html.H<M>) {
  return h.div
    .class(n.skeletonFooter)
    .attr('aria-hidden', 'true')
    .children(
      Skeleton(h, { width: 32, height: 32, radius: 16 }),
      Skeleton(h, { height: 14, width: 96, radius: 4 }),
    )
}

const Props = Schema.Struct({
  className: text,
  style: text,
  collapsed: flag,
  defaultCollapsed: flag,
  hidden: flag,
  hotkey: flag,
  loading: flag,
  collapseLabel: text,
  expandLabel: text,
  openNavigationLabel: text,
  closeNavigationLabel: text,
  skipToContentLabel: text,
  hasBrand: flag,
  hasTools: flag,
})
const Msg = UiSchema.TaggedEnum({ Toggle: {}, Close: {}, Resize: { compact: Schema.Boolean } })
const Events = UiSchema.TaggedEnum({ Changed: { collapsed: Schema.Boolean } })
const observe = Mount.makeStream('ConsoleShell.Observe', {}, (root: HTMLElement) =>
  Stream.callback<typeof Msg.Type>((queue) => {
    const controller = new AbortController()
    const { signal } = controller
    const media = window.matchMedia('(max-width: 991px)')
    const resize = () => Queue.offerUnsafe(queue, Msg.Resize({ compact: media.matches }))
    resize()
    media.addEventListener('change', resize, { signal })
    root.addEventListener(
      'keydown',
      (event) => {
        if (
          root.dataset.hotkey === 'false' ||
          event.key.toLowerCase() !== 'b' ||
          !(event.metaKey || event.ctrlKey) ||
          event.altKey ||
          event.repeat
        )
          return
        if (
          event.target instanceof HTMLElement &&
          (event.target.isContentEditable || event.target.matches('input,textarea,select'))
        )
          return
        event.preventDefault()
        Queue.offerUnsafe(queue, Msg.Toggle())
      },
      { signal },
    )
    root.addEventListener(
      'click',
      (event) => {
        if (event.target === root.firstElementChild) {
          event.preventDefault()
          root.querySelector<HTMLElement>(':scope > .el-console-workspace > main')?.focus()
        }
      },
      { signal },
    )
    return Effect.addFinalizer(() => Effect.sync(() => controller.abort()))
  }),
)
const follow = Mount.makeStream('ConsoleShell.Follow', {}, (drawer: HTMLElement) =>
  Stream.callback<typeof Msg.Type>((queue) => {
    const close = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest('a[href]') &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        !event.altKey
      )
        Queue.offerUnsafe(queue, Msg.Close())
    }
    drawer.addEventListener('click', close, true)
    return Effect.addFinalizer(() => Effect.sync(() => drawer.removeEventListener('click', close, true)))
  }),
)
const Shell = Html.component({
  name: 'ConsoleShell',
  props: Props,
  message: Msg,
  events: Events,
  model: Schema.Struct({ compact: Schema.Boolean, open: Schema.Boolean, collapsed: Schema.Boolean }),
  slots: ['brand', 'sidebar', 'rail', 'breadcrumb', 'tools', 'body'],
}).make({
  init: ({ props }) => ({ compact: false, open: false, collapsed: props.defaultCollapsed ?? false }),
  update: {
    Resize: ($, { compact }) => $.evolve({ compact, open: false }),
    Close: ($) => $.evolve({ open: false }),
    Toggle: ($) => {
      if ($.model.compact) return $.evolve({ open: !$.model.open })
      const collapsed = !($.props.collapsed ?? $.model.collapsed)
      const event = Events.Changed({ collapsed })
      return $.props.collapsed === undefined ? $.evolve({ collapsed }).emit(event) : $.emit(event)
    },
  },
  view: (h, m) => {
    const p = h.props
    const rail = !m.compact && (p.collapsed ?? m.collapsed)
    const id = h.id('main')
    const label = m.compact
      ? (p.openNavigationLabel ?? 'Open navigation')
      : rail
        ? (p.expandLabel ?? 'Expand sidebar')
        : (p.collapseLabel ?? 'Collapse sidebar')
    const sidebar = h.div.style({ display: 'contents' }).children(
      (p.hasBrand || m.compact) &&
        h.div
          .class(s.brand)
          .attr('data-collapsed', String(rail))
          .children(
            h.slots.brand,
            m.compact &&
              Button(h, {
                label: '',
                variant: 'text',
                icon: glyph('M18 6 6 18M6 6l12 12'),
                onPress: Msg.Close(),
              })
                .class(s.brandClose)
                .attr('aria-label', p.closeNavigationLabel ?? 'Close navigation'),
          ),
      rail ? h.slots.rail : h.slots.sidebar,
    )
    return h.div
      .class('el-console', s.shell, p.className)
      .attrs({
        'data-console-shell': '',
        hidden: p.hidden ? '' : undefined,
        'data-hotkey': String(p.hotkey !== false),
        'data-collapsed': String(rail),
        'data-compact': String(m.compact),
        style: p.style,
      })
      .onMount(observe())
      .children(
        h.a
          .class(s.skipLink)
          .attr('href', `#${id}`)
          .children(p.skipToContentLabel ?? 'Skip to content'),
        h.aside
          .class(rail ? s.rail : s.sidebar)
          .attr('data-collapsed', String(rail))
          .children(!m.compact && sidebar),
        m.compact &&
          Drawer(h, {
            placement: 'left',
            width: 272,
            open: m.open && !p.hidden,
            closable: false,
            onClose: Msg.Close(),
            content: [h.div.class('el-console-drawer').onMount(follow()).children(sidebar)],
          }),
        h.div.class(s.workspace, 'el-console-workspace').children(
          h.header.class(s.topbar).children(
            Button(h, {
              label: '',
              variant: 'text',
              icon: glyph('M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM9 3v18'),
              onPress: Msg.Toggle(),
            }).attr('aria-label', label),
            h.span.class(s.topbarDivider).attr('aria-hidden', 'true'),
            h.div.class(s.topbarMain).children(h.slots.breadcrumb),
            p.hasTools && h.div.class(s.tools).children(h.slots.tools),
          ),
          h.main
            .class(s.main)
            .attrs({ id, tabindex: '-1', 'aria-busy': p.loading ? 'true' : undefined })
            .children(h.slots.body),
        ),
      )
  },
})
type RailSlot<M> = View.Input<M> | ((collapsed: boolean) => View.Input<M>)
export type ConsoleShellProps<M> = Omit<typeof Props.Type, 'hasBrand' | 'hasTools'> & {
  readonly key?: string
  readonly onCollapsedChange?: (collapsed: boolean) => NoInfer<M>
  readonly brand?: View.Input<M>
  readonly breadcrumb?: View.Input<M>
  readonly tools?: View.Input<M>
  readonly children?: View.Input<M>
  readonly navigation?: RailSlot<M>
  readonly footer?: RailSlot<M>
  readonly loadingNavigation?: View.Input<M>
  readonly loadingContent?: View.Input<M>
}
export function ConsoleShell<M>(h: Html.H<M>, options: ConsoleShellProps<M>) {
  const {
    key,
    onCollapsedChange,
    brand,
    breadcrumb,
    tools,
    children,
    navigation,
    footer,
    loadingNavigation,
    loadingContent,
    ...props
  } = options
  const node = (value: View.Input<M>) =>
    View.toNode<M, never>(h.div.style({ display: 'contents' }).children(value))
  const sidebar = (rail: boolean) => {
    const nav = props.loading
      ? (loadingNavigation ?? loadingNav(h))
      : typeof navigation === 'function'
        ? navigation(rail)
        : navigation
    const bottom = props.loading ? loadingFooter(h) : typeof footer === 'function' ? footer(rail) : footer
    return node([
      h.div.class(s.navSlot).children(nav),
      bottom && h.div.class(s.sidebarBottom).children(bottom),
    ])
  }
  const slots = {
    brand: node(brand),
    breadcrumb: node(breadcrumb),
    tools: node(tools),
    sidebar: sidebar(false),
    rail: sidebar(true),
    body: node(props.loading ? (loadingContent ?? Spin(h, {})) : children),
  }
  return Shell<M, never, typeof slots>(h, {
    key,
    props: { ...props, hasBrand: !!brand, hasTools: !!tools },
    slots,
    onEmit: { Changed: ({ collapsed }) => onCollapsedChange?.(collapsed) },
  })
}
