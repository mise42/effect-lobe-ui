// Adapted from Lobe UI 6.31 List, A and GlideHighlight (MIT, see LICENSE.lobe-ui).
import { Effect, Schema, Stream } from 'effect'
import { Mount, UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { classes as c } from '../../lib/styles/list'
import { Icon, type IconNode } from '../actions/index'

/** Chain anchor attributes, events and children on the returned builder. */
export function A<Msg>(h: Html.H<Msg>) {
  return h.a.class('lobe-a')
}

export interface GlideHighlightProps<Msg> {
  readonly children: View.Input<Msg>
  readonly disabled?: boolean
  readonly rowSelector?: string
  readonly className?: string
  readonly style?: Html.Style
  readonly classNames?: { readonly highlight?: string }
  readonly styles?: { readonly highlight?: Html.Style }
}

// Keep measured positions separate from caller overrides in styles.highlight.
const bounds = {
  left: 'var(--el-glide-left, 0px)',
  top: 'var(--el-glide-top, 0px)',
  width: 'var(--el-glide-width, 0px)',
  height: 'var(--el-glide-height, 0px)',
}

// Mount on the layer so removing it also releases the container's listeners.
const Track = Mount.makeStream(
  'GlideHighlight',
  {
    args: { selector: Schema.String, disabled: Schema.Boolean, standalone: Schema.Boolean },
  },
  (layer: HTMLElement, initial, changes) =>
    Stream.callback<never>(() =>
      Effect.gen(function* () {
        const root = layer.parentElement!
        let options = initial
        let visible = false
        let moving = false
        let look: string = c.highlight
        const paint = (show: boolean) => {
          visible = show
          if (options.standalone) {
            root.toggleAttribute('data-visible', visible)
            root.toggleAttribute('data-gliding', moving)
          }
          layer.classList.remove(...look.split(' '))
          look = visible ? (moving ? c.moving : c.visible) : moving ? c.fading : c.highlight
          layer.classList.add(...look.split(' '))
        }
        const hide = () => {
          if (visible) paint(false)
        }
        const move = ({ target, type }: Event) => {
          if (
            options.disabled ||
            !(target instanceof Element) ||
            (type === 'focusin' && !target.matches(':focus-visible'))
          )
            return
          const row = target.closest(options.selector)
          if (!(row instanceof HTMLElement) || !root.contains(row)) return
          if (row.matches('[disabled],[aria-disabled="true"],[data-disabled]')) return hide()
          const box = row.getBoundingClientRect()
          const origin = root.getBoundingClientRect()
          const next = Object.entries({
            '--el-glide-left': `${box.left - origin.left - root.clientLeft + root.scrollLeft}px`,
            '--el-glide-top': `${box.top - origin.top - root.clientTop + root.scrollTop}px`,
            '--el-glide-width': `${box.width}px`,
            '--el-glide-height': `${box.height}px`,
          })
          if (visible && next.every(([key, value]) => layer.style.getPropertyValue(key) === value)) return
          moving = visible
          paint(true)
          for (const [key, value] of next) layer.style.setProperty(key, value)
        }
        const blur = ({ relatedTarget }: FocusEvent) => {
          if (!(relatedTarget instanceof Node && root.contains(relatedTarget)) && !root.matches(':hover'))
            hide()
        }
        const controller = new AbortController()
        const { signal } = controller
        root.addEventListener('mouseover', move, { signal })
        root.addEventListener('mouseleave', hide, { signal })
        root.addEventListener('focusin', move, { signal })
        root.addEventListener('focusout', blur, { signal })
        yield* Effect.addFinalizer(() => Effect.sync(() => controller.abort()))
        yield* Stream.runForEach(changes, (args) =>
          Effect.sync(() => {
            options = args
            if (args.disabled) hide()
          }),
        )
      }),
    ),
)

export function GlideHighlight<Msg>(h: Html.H<Msg>, options: GlideHighlightProps<Msg>) {
  const { rowSelector = '[data-glide-row]', disabled = false } = options
  return h.div
    .class('lobe-glide-highlight', c.container, options.className)
    .style(options.style ?? {})
    .children(
      h.span
        .class('lobe-glide-highlight__highlight', c.highlight, options.classNames?.highlight)
        .attr('aria-hidden', 'true')
        .style({ ...bounds, ...options.styles?.highlight })
        .onMount(Track({ selector: rowSelector, disabled, standalone: true })),
      options.children,
    )
}

const Key = Schema.Union([Schema.String, Schema.Number])
type Key = typeof Key.Type
export type ListMarker = 'none' | 'rich' | 'bullet' | 'number'
export type ListSemanticName =
  'actions' | 'children' | 'description' | 'extra' | 'item' | 'label' | 'marker' | 'row'
export interface ListClickInfo<Msg> {
  readonly item: ListItemType<Msg>
  readonly key: Key
}
export interface ListExtraRenderInfo<Msg> {
  readonly item: ListItemType<Msg>
  readonly interactive: boolean
}
export interface ListDividerType {
  readonly type: 'divider'
  readonly key?: Key
}
export interface ListItemType<Msg> {
  readonly key: Key
  readonly type?: undefined
  readonly label: View.Input<Msg>
  readonly description?: View.Input<Msg>
  readonly children?: View.Input<Msg>
  readonly avatar?: View.Input<Msg>
  readonly icon?: IconNode
  readonly marker?: View.Input<Msg>
  readonly markerSize?: number
  readonly extra?: View.Input<Msg>
  readonly value?: View.Input<Msg>
  readonly actions?: View.Input<Msg>
  readonly showAction?: boolean
  readonly href?: string
  readonly danger?: boolean
  readonly disabled?: boolean
  readonly className?: string
  readonly style?: Html.Style
  readonly onClick?: (info: ListClickInfo<Msg>) => NoInfer<Msg>
}
export type ListItem<Msg> = ListItemType<Msg> | ListDividerType
export interface ListProps<Msg> {
  readonly key?: string
  readonly ariaLabel?: string
  readonly items: readonly (ListItem<Msg> | string)[]
  readonly interactive?: boolean | 'auto'
  readonly selectable?: boolean
  readonly activeKey?: Key | null
  readonly defaultActiveKey?: Key
  readonly onActiveChange?: (key: Key) => NoInfer<Msg>
  readonly onClick?: (info: ListClickInfo<Msg>) => NoInfer<Msg>
  readonly compact?: boolean
  readonly glide?: boolean
  readonly marker?: ListMarker
  readonly start?: number
  readonly maxMarkerSize?: number
  readonly direction?: 'vertical' | 'horizontal'
  readonly connector?: 'solid' | 'none'
  readonly variant?: 'borderless' | 'filled' | 'outlined'
  readonly extraPlacement?: 'label' | 'end'
  readonly extraRender?: (info: ListExtraRenderInfo<Msg>) => View.Input<Msg>
  readonly className?: string
  readonly style?: Html.Style
  readonly classNames?: Partial<Record<ListSemanticName, string>>
  readonly styles?: Partial<Record<ListSemanticName, Html.Style>>
}

const Pick = Schema.Struct({ key: Key, index: Schema.Number })
const Events = UiSchema.TaggedEnum({ ItemClick: Pick.fields, Click: Pick.fields, Changed: { key: Key } })
const Selection = Html.component({
  name: 'List',
  props: Schema.Struct({
    activeKey: Schema.optional(Schema.NullOr(Key)),
    defaultActiveKey: Schema.optional(Key),
    selectable: Schema.Boolean,
  }),
  model: Schema.Struct({ inner: Schema.NullOr(Key) }),
  message: Pick,
  events: Events,
}).make({
  init: ({ props }) => ({ inner: props.defaultActiveKey ?? null }),
  update: ($, pick) => {
    const { activeKey, selectable } = $.props
    const changed = selectable && pick.key !== (activeKey === undefined ? $.model.inner : activeKey)
    const next = $.evolve({ inner: changed && activeKey === undefined ? pick.key : $.model.inner }).emit(
      Events.ItemClick(pick),
      Events.Click(pick),
    )
    return changed ? next.emit(Events.Changed({ key: pick.key })) : next
  },
  parts: (p, model) => ({
    current: p.props.activeKey === undefined ? model.inner : p.props.activeKey,
    button: p.part('button', (b, pick: typeof Pick.Type) => b.on('click', pick)),
    link: p.part('a', (b, pick: typeof Pick.Type) => b.on('click', pick)),
  }),
})

const flag = (value?: boolean) => (value ? '' : undefined)
const state = (value?: boolean) => (value ? 'on' : 'off')

export function List<Msg>(h: Html.H<Msg>, options: ListProps<Msg>) {
  const {
    activeKey,
    defaultActiveKey,
    selectable = false,
    interactive = true,
    glide,
    compact,
    marker = 'none',
    variant = 'borderless',
    direction = 'vertical',
    connector = 'none',
    styles,
    classNames,
    onClick,
    extraRender,
  } = options
  const mode = direction === 'horizontal' ? 'horizontal' : marker === 'rich' ? 'none' : marker
  const native = mode === 'bullet' || mode === 'number'
  const onLabel = options.extraPlacement === 'label'
  const items = options.items.map((raw, index): ListItem<Msg> =>
    typeof raw === 'string' ? { key: index, label: raw } : raw,
  )
  const slot = (name: ListSemanticName, look: string) =>
    h.span.class(`lobe-list__${name}`, look, classNames?.[name]).style(styles?.[name] ?? {})
  return Selection(h, {
    key: options.key,
    props: { activeKey, defaultActiveKey, selectable },
    onEmit: (event) => {
      if (event._tag === 'Changed') return options.onActiveChange?.(event.key)
      const item = items[event.index]
      if (item.type !== 'divider')
        return (event._tag === 'Click' ? onClick : item.onClick)?.({ item, key: event.key })
    },
    view: ({ current, button, link }) =>
      (marker === 'number' ? h.ol : h.ul)
        .class('lobe-list', c.root[variant][mode], glide && c.glideRoot, options.className)
        .attrs({
          role: native ? undefined : 'list',
          'aria-label': options.ariaLabel,
          start: marker === 'number' ? options.start?.toString() : undefined,
          'data-compact': flag(compact),
          'data-connector': connector,
          'data-direction': direction,
          'data-glide': flag(glide),
          'data-marker': marker,
          'data-selectable': flag(selectable),
          'data-variant': variant,
        })
        .style(options.style ?? {})
        .children(
          glide &&
            h.li
              .class('lobe-list__glide', c.highlight)
              .attrs({ role: 'presentation', 'aria-hidden': 'true' })
              .style(bounds)
              .onMount(Track({ selector: '.lobe-list__item', disabled: false, standalone: false })),
          items.map((item, index) => {
            if (item.type === 'divider')
              return h.li
                .key(`divider:${item.key ?? index}`)
                .class('lobe-list__divider', c.divider)
                .attr('role', 'separator')
            const { key, disabled, href, danger } = item
            const active = current === key
            const enabled =
              interactive === 'auto'
                ? !disabled && !!(selectable || onClick || item.onClick || href)
                : interactive
            const anchor = enabled && href && !disabled
            const pick = { key, index }
            const element = !enabled
              ? h.span
              : anchor
                ? link(A(h), pick).attr('href', href)
                : (disabled ? h.button : button(h.button, pick)).attr('type', 'button')
            const look =
              c.item[!enabled ? 'plain' : glide ? 'glide' : 'button'][state(compact)][state(active)][
                state(danger)
              ][state(disabled)]
            const leading = item.avatar ?? (item.icon ? Icon(h, { icon: item.icon, size: 16 }) : item.marker)
            const size = item.markerSize ?? options.maxMarkerSize
            const width = size === undefined ? undefined : `${size}px`
            const label = slot('label', onLabel ? c.headLabel : c.label)
              .class('lobe-list-label')
              .children(item.label)
            const value = extraRender
              ? extraRender({ item, interactive: enabled })
              : (item.extra ?? item.value)
            const extra = value != null && slot('extra', c.extra).children(value)
            return h.li
              .key(`${typeof key}:${key}`)
              .class(
                'lobe-list__row',
                native && item.marker != null ? c.customMarker : c.row,
                classNames?.row,
              )
              .style(styles?.row ?? {})
              .children(
                element
                  .class(
                    'lobe-list__item',
                    look,
                    connector === 'solid' && c.connector,
                    classNames?.item,
                    item.className,
                  )
                  .attrs({
                    'aria-current': enabled && active ? (anchor ? 'page' : 'true') : undefined,
                    'aria-disabled': disabled ? 'true' : undefined,
                    'data-active': flag(active),
                    'data-danger': flag(danger),
                    'data-disabled': flag(disabled),
                  })
                  .style({ ...styles?.item, ...item.style })
                  .children(
                    leading != null &&
                      h.span
                        .class('lobe-list__marker', c.marker, classNames?.marker)
                        .attr('aria-hidden', 'true')
                        .style({ minWidth: width, maxWidth: width, ...styles?.marker })
                        .children(leading),
                    h.span
                      .class('lobe-list__body', c.body)
                      .children(
                        onLabel ? h.span.class('lobe-list__head', c.head).children(label, extra) : label,
                        item.description != null &&
                          slot('description', c.description).children(item.description),
                        item.children != null && slot('children', c.children).children(item.children),
                      ),
                    !onLabel && extra,
                  ),
                item.actions != null &&
                  slot('actions', item.showAction ? c.showAction : c.actions).children(item.actions),
              )
          }),
        ),
  })
}
