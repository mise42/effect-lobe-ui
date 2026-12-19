import { Effect, Schema } from 'effect'
import { Component, Mount, UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Tabs as KitTabs, TabsOrientation, TabsTab as TabEntry } from 'effect/ui/kit'
import { Icon, type IconNode } from '../actions/index'

const chevronRight: IconNode = [['path', { d: 'm9 18 6-6-6-6' }]]
const check: IconNode = [['path', { d: 'M20 6 9 17l-5-5' }]]

export type TabsVariant = 'rounded' | 'square' | 'point'
export type TabsSize = 'small' | 'middle' | 'large'

export interface TabsItem<Msg> {
  readonly key: string
  readonly label: View.Input<Msg, never>
  readonly icon?: View.Input<Msg, never>
  readonly disabled?: boolean
  /** The panel's content. When no item has one, Tabs draws only the list, as Lobe does. */
  readonly children?: View.Input<Msg, never>
}

type Look = { readonly className?: string; readonly style?: Html.Style }
type Appearance = Look & {
  readonly variant?: TabsVariant
  readonly size?: TabsSize
  readonly orientation?: TabsOrientation
  readonly key?: string
}
type Context = {
  readonly parts: Component.Headless.Parts<typeof KitTabs>
  readonly variant: TabsVariant
  readonly size: TabsSize
}
type Slot = 'root' | 'list' | 'tab' | 'panel' | 'indicator'

const Selection = UiSchema.TaggedEnum({ Selected: { value: Schema.String } })
const Value = Schema.NullOr(Schema.String)
const TabState = Html.component({
  name: 'LobeTabs',
  props: Schema.Struct({
    value: Schema.optional(Value),
    defaultValue: Value,
    tabs: Schema.Array(TabEntry),
    orientation: Schema.optional(TabsOrientation),
    activateOnFocus: Schema.optional(Schema.Boolean),
    loopFocus: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({ value: Value }),
  message: Selection,
  events: Selection,
}).make({
  init: ({ props }) => ({ value: props.defaultValue }),
  update: {
    Selected: ($, event) => $.evolve({ value: event.value }).emit(event),
  },
  parts: (p, model) => {
    const { value = model.value, tabs, orientation, activateOnFocus, loopFocus } = p.props
    return p.child(KitTabs, {
      props: { value, tabs, orientation, activateOnFocus, loopFocus },
      onEmit: { Selected: ({ value }) => Selection.Selected({ value }) },
      parts: (parts) => parts,
    })
  },
})

/** Register tab order, disabled state and per-panel keepMounted here, before Kit draws the parts. */
export function TabsRoot<Msg>(
  h: Html.H<Msg>,
  options: Appearance & {
    readonly tabs: readonly TabEntry[]
    readonly value?: string | null
    readonly defaultValue?: string | null
    readonly onValueChange?: (value: string) => NoInfer<Msg>
    readonly activateOnFocus?: boolean
    readonly loopFocus?: boolean
    readonly view: (context: Context) => View.Input<Msg>
  },
) {
  const {
    tabs,
    value,
    orientation,
    activateOnFocus,
    loopFocus,
    variant = 'rounded',
    size = 'middle',
  } = options
  const defaultValue =
    options.defaultValue === undefined
      ? (tabs.find((tab) => !tab.disabled)?.value ?? null)
      : options.defaultValue
  return TabState(h, {
    key: options.key,
    props: { tabs, value, defaultValue, orientation, activateOnFocus, loopFocus },
    onEmit: ({ value }) => options.onValueChange?.(value),
    view: (parts) =>
      parts
        .root(
          h.div
            .class('lobe-tabs el-tabs', options.className)
            .style(options.style ?? {})
            .attrs({ 'data-size': size, 'data-variant': variant }),
        )
        .children(options.view({ parts, variant, size })),
  })
}

export function TabsList<Msg>(
  h: Html.H<Msg>,
  ctx: Context,
  options: Look & {
    readonly label?: string
    readonly variant?: TabsVariant
    readonly children: View.Input<Msg>
  },
) {
  return ctx.parts
    .list(
      h.div
        .class('lobe-tabs__list el-tabs-list', options.className)
        .style(options.style ?? {})
        .attrs({ 'aria-label': options.label, 'data-variant': options.variant ?? ctx.variant }),
    )
    .children(options.children)
}

// Reveal an offscreen default without moving focus or scrolling the surrounding page.
const Reveal = Mount.make('Tabs.Reveal', {}, (tab: HTMLElement) =>
  Effect.sync(() => {
    const list = tab.closest('[role=tablist]')
    if (list && list.scrollWidth > list.clientWidth) {
      const bounds = list.getBoundingClientRect()
      const box = tab.getBoundingClientRect()
      if (box.left < bounds.left) list.scrollLeft += box.left - bounds.left
      else if (box.right > bounds.right) list.scrollLeft += box.right - bounds.right
    }
    return Component.noop
  }),
)

export function TabsTab<Msg>(
  h: Html.H<Msg>,
  ctx: Context,
  options: Look & {
    readonly value: string
    readonly variant?: TabsVariant
    readonly size?: TabsSize
    readonly icon?: View.Input<Msg>
    readonly children: View.Input<Msg>
  },
) {
  const button = h.button
    .class('lobe-tabs__tab el-tabs-tab', options.className)
    .style(options.style ?? {})
    .attrs({ 'data-size': options.size ?? ctx.size, 'data-variant': options.variant ?? ctx.variant })
  return ctx.parts
    .tab({
      value: options.value,
      element: ctx.parts.value === options.value ? button.onMount(Reveal()) : button,
    })
    .children(options.icon, options.children)
}

export function TabsPanel<Msg>(
  h: Html.H<Msg>,
  ctx: Context,
  options: Look & {
    readonly value: string
    readonly children?: View.Input<Msg>
  },
) {
  return ctx.parts
    .panel({
      value: options.value,
      element: h.div.class('lobe-tabs__panel el-tabs-panel', options.className).style(options.style ?? {}),
    })
    ?.children(options.children)
}

export function TabsIndicator<Msg>(
  h: Html.H<Msg>,
  ctx: Context,
  options: Look & { readonly variant?: TabsVariant } = {},
) {
  return ctx.parts.indicator(
    h.span
      .class('lobe-tabs__indicator lobe-tabs-indicator el-tabs-indicator', options.className)
      .style(options.style ?? {})
      .attr('data-variant', options.variant ?? ctx.variant),
  )
}

export function Tabs<Msg>(
  h: Html.H<Msg>,
  options: Appearance & {
    readonly items?: ReadonlyArray<TabsItem<Msg>>
    readonly activeKey?: string
    readonly defaultActiveKey?: string
    readonly onChange?: (key: string) => NoInfer<Msg>
    readonly classNames?: Partial<Record<Slot, string>>
    readonly styles?: Partial<Record<Slot, Html.Style>>
    /** Accessible name of the tab list. */
    readonly label?: string
  },
) {
  const { items = [], classNames, styles } = options
  const look = (slot: Slot) => ({ className: classNames?.[slot], style: styles?.[slot] })
  const panels = items.some((item) => item.children != null)
  return TabsRoot(h, {
    ...options,
    className: [classNames?.root, options.className].filter(Boolean).join(' '),
    style: { ...options.style, ...styles?.root },
    value: options.activeKey,
    defaultValue: options.defaultActiveKey,
    onValueChange: options.onChange,
    tabs: items.map(({ key, disabled }) => ({ value: key, disabled })),
    view: (ctx) => [
      TabsList(h, ctx, {
        ...look('list'),
        label: options.label,
        children: [
          TabsIndicator(h, ctx, look('indicator')),
          ...items.map((item) =>
            TabsTab(h, ctx, { ...look('tab'), value: item.key, icon: item.icon, children: item.label }),
          ),
        ],
      }),
      ...(panels
        ? items.map((item) =>
            TabsPanel(h, ctx, { ...look('panel'), value: item.key, children: item.children }),
          )
        : []),
    ],
  })
}

export interface BreadcrumbItem<Msg> {
  readonly title: View.Input<Msg, never>
  readonly href?: string
  /**
   * Sent on click. With `href` too, a plain click sends it instead of following the link,
   * as a client-side router does; a click with a modifier key, such as opening a new tab, follows it.
   */
  readonly onClick?: Msg
}

/**
 * Lobe `Breadcrumb`: a `nav` with an ordered list, chevrons between items, and the last item
 * marked `aria-current="page"`. An item with `href` is a link, one with only `onClick` a button,
 * and any other plain text, so only the first two take focus.
 */
export function Breadcrumb<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly items: ReadonlyArray<BreadcrumbItem<Msg>>
    readonly separator?: View.Input<Msg, never>
    /** Accessible name of the `nav`; Lobe uses "breadcrumb". */
    readonly label?: string
  },
) {
  const { items, label = 'breadcrumb' } = options
  const title = ({ title, href, onClick }: BreadcrumbItem<Msg>) => {
    if (href !== undefined) {
      const link = h.a.class('lobe-breadcrumb__link el-breadcrumb-link').attr('href', href)
      return (
        onClick === undefined
          ? link
          : link.on(
              'click',
              (e: Html.PointerPayload) => (e.ctrl || e.meta || e.shift || e.alt ? undefined : onClick),
              { preventDefault: true },
            )
      ).children(title)
    }
    if (onClick !== undefined)
      return h.button
        .class('lobe-breadcrumb__link el-breadcrumb-button')
        .attr('type', 'button')
        .on('click', onClick)
        .children(title)
    return title
  }
  return h.nav
    .class('lobe-breadcrumb el-breadcrumb')
    .attr('aria-label', label)
    .children(
      h.ol.class('lobe-breadcrumb__list el-breadcrumb-list').children(
        ...items.map((item, index) => {
          const last = index === items.length - 1
          return h.li
            .class('lobe-breadcrumb__item el-breadcrumb-item')
            .attrs({ 'aria-current': last ? 'page' : undefined })
            .children(
              title(item),
              last
                ? null
                : h.span
                    .class('lobe-breadcrumb__separator el-breadcrumb-separator')
                    .attr('aria-hidden', 'true')
                    .children(options.separator ?? Icon(h, { icon: chevronRight, size: 14 })),
            )
        }),
      ),
    )
}

export type StepStatus = 'wait' | 'process' | 'finish' | 'error'

export interface StepItem<Msg> {
  readonly title?: View.Input<Msg, never>
  readonly description?: View.Input<Msg, never>
  /** Time or date at the end of the title row. */
  readonly time?: View.Input<Msg, never>
  /** Replaces the number or check in the indicator. */
  readonly icon?: View.Input<Msg, never>
  readonly status?: StepStatus
}

/**
 * Lobe `Steps`, a progress display that takes no input. Steps before `current` are finished,
 * `current` is in process and marked `aria-current="step"`, and later ones wait; an item's own
 * `status` wins. Without `current` or a status, a step is a neutral guide.
 */
export function Steps<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly items: ReadonlyArray<StepItem<Msg>>
    readonly current?: number
    readonly orientation?: 'horizontal' | 'vertical'
    readonly variant?: 'default' | 'dot'
    /** Accessible name of the list, such as "Upload progress". */
    readonly label?: string
  },
) {
  const { items, current, orientation = 'horizontal', variant = 'default' } = options
  const statusOf = (item: StepItem<Msg>, index: number): StepStatus | 'guide' =>
    item.status ??
    (current === undefined ? 'guide' : index < current ? 'finish' : index === current ? 'process' : 'wait')
  return h.ol
    .class('lobe-steps el-steps')
    .attrs({ 'data-orientation': orientation, 'data-variant': variant, 'aria-label': options.label })
    .children(
      ...items.map((item, index) => {
        const status = statusOf(item, index)
        const last = index === items.length - 1
        const indicator =
          variant === 'dot'
            ? null
            : (item.icon ?? (status === 'finish' ? Icon(h, { icon: check, size: 12 }) : String(index + 1)))
        const title =
          item.title == null
            ? null
            : h.div
                .class('lobe-steps__title el-steps-title')
                .attrs({
                  'data-status': status,
                  title:
                    orientation === 'horizontal' && typeof item.title === 'string' ? item.title : undefined,
                })
                .children(item.title)
        return h.li
          .class('lobe-steps__item el-steps-item')
          .attrs({
            'data-status': status,
            'data-last': last ? '' : undefined,
            'aria-current': current !== undefined && index === current ? 'step' : undefined,
          })
          .children(
            h.span
              .class('lobe-steps__indicator el-steps-indicator')
              .attr('data-status', status)
              .children(indicator),
            item.title == null && item.description == null && item.time == null
              ? null
              : h.div
                  .class('lobe-steps__body el-steps-body')
                  .children(
                    item.time == null
                      ? title
                      : h.div
                          .class('lobe-steps__head el-steps-head')
                          .children(
                            title ?? h.span,
                            h.span.class('lobe-steps__time el-steps-time').children(item.time),
                          ),
                    item.description == null
                      ? null
                      : h.div
                          .class('lobe-steps__description el-steps-description')
                          .children(item.description),
                  ),
            last
              ? null
              : h.span
                  .class('lobe-steps__connector el-steps-connector')
                  .attrs({ 'aria-hidden': 'true', 'data-status': status }),
          )
      }),
    )
}
