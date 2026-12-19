// Adapted from Lobe UI 6.31 DraggablePanel (MIT, see LICENSE.lobe-ui).
import { Effect, Queue, Schema, Stream } from 'effect'
import { type Component, Mount, UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Icon } from '../actions'
import { classes as c } from '../../lib/styles/draggable-panel'

const Placement = Schema.Literals(['left', 'right', 'top', 'bottom'])
export type DraggablePanelPlacement = typeof Placement.Type
const axes = {
  left: { vertical: false, sign: 1, inset: 'insetInlineEnd', toggle: c.toggleRight, float: c.leftFloat },
  right: { vertical: false, sign: -1, inset: 'insetInlineStart', toggle: c.toggleLeft, float: c.rightFloat },
  top: { vertical: true, sign: 1, inset: 'insetBlockEnd', toggle: c.toggleBottom, float: c.topFloat },
  bottom: { vertical: true, sign: -1, inset: 'insetBlockStart', toggle: c.toggleTop, float: c.bottomFloat },
}
const optionalNumber = Schema.optional(Schema.Number)
const Props = Schema.Struct({
  placement: Placement,
  defaultSize: Schema.Number,
  size: optionalNumber,
  min: Schema.Number,
  max: optionalNumber,
  defaultExpand: Schema.Boolean,
  expand: Schema.optional(Schema.Boolean),
  expandable: Schema.Boolean,
  collapseThreshold: optionalNumber,
  showBorder: Schema.Boolean,
})
const change = { size: Schema.Number, delta: Schema.Number }
const Events = UiSchema.TaggedEnum({
  Changed: change,
  Dragging: change,
  Expanded: { expand: Schema.Boolean },
})
const Msg = UiSchema.TaggedEnum({
  Toggle: {},
  Reset: {},
  Move: { offset: Schema.Number, start: Schema.Number },
  Finish: { cancel: Schema.Boolean },
  Key: { key: Schema.String, step: Schema.Number },
})

// Capture keeps the drag local even when the preview shrinks to zero.
const Track = Mount.makeStream('DraggablePanelTrack', {}, (node: HTMLElement) =>
  Stream.callback<typeof Msg.Type>((queue) => {
    const controller = new AbortController()
    const { signal } = controller
    const send = (msg: typeof Msg.Type) => Queue.offerUnsafe(queue, msg)
    const axis = () => axes[node.dataset.placement as DraggablePanelPlacement]
    const sign = () => axis().sign * (!axis().vertical && getComputedStyle(node).direction === 'rtl' ? -1 : 1)
    let down: PointerEvent | undefined
    let dragged = false
    let start = 0,
      direction = 1
    const body = node.ownerDocument.body.style
    let saved: Partial<CSSStyleDeclaration> | undefined
    const release = () => {
      if (saved) Object.assign(body, saved)
      saved = undefined
      window.removeEventListener('keydown', escape, true)
    }
    const finish = (cancel: boolean) => {
      if (down && dragged) send(Msg.Finish({ cancel }))
      down = undefined
      release()
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        finish(true)
      }
    }
    node.addEventListener(
      'pointerdown',
      (e) => {
        if (down || e.button !== 0) return
        node.setPointerCapture(e.pointerId)
        down = e
        dragged = false
      },
      { signal },
    )
    node.addEventListener(
      'pointermove',
      (e) => {
        if (down?.pointerId !== e.pointerId) return
        const x = e.clientX - down.clientX,
          y = e.clientY - down.clientY
        if (!dragged) {
          if (Math.hypot(x, y) < 3) return
          dragged = true
          direction = sign()
          start = Number(node.getAttribute('aria-valuenow'))
          saved = {
            cursor: body.cursor,
            userSelect: body.userSelect,
            webkitUserSelect: body.webkitUserSelect,
          }
          Object.assign(body, {
            cursor: getComputedStyle(node).cursor,
            userSelect: 'none',
            webkitUserSelect: 'none',
          })
          window.addEventListener('keydown', escape, true)
        }
        send(Msg.Move({ start, offset: direction * (axis().vertical ? y : x) }))
      },
      { signal },
    )
    for (const type of ['pointercancel', 'pointerup', 'lostpointercapture'] as const)
      node.addEventListener(
        type,
        (e) => {
          if (down?.pointerId === e.pointerId) finish(type === 'pointercancel')
        },
        { signal },
      )
    node.addEventListener(
      'dblclick',
      () => {
        if (!dragged) send(Msg.Reset())
      },
      { signal },
    )
    node.addEventListener(
      'keydown',
      (e) => {
        const key = e.key
        const arrows = axis().vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
        if (!arrows.includes(key) && !['Home', 'End', 'PageUp', 'PageDown', 'Enter', ' '].includes(key))
          return
        e.preventDefault()
        if (down) return
        if (key === 'Enter' || key === ' ') {
          node
            .closest('aside')
            ?.querySelector<HTMLButtonElement>('.lobe-draggable-panel__toggle button')
            ?.focus()
          return void send(Msg.Toggle())
        }
        const step = (e.shiftKey || key.startsWith('Page') ? 50 : 10) * sign()
        send(Msg.Key({ key, step: key === arrows[0] || key === 'PageUp' ? -step : step }))
      },
      { signal },
    )
    return Effect.addFinalizer(() =>
      Effect.sync(() => {
        controller.abort()
        release()
      }),
    )
  }),
)

const Panel = Html.component({
  name: 'DraggablePanel',
  props: Props,
  events: Events,
  message: Msg,
  model: Schema.Struct({
    size: Schema.Number,
    expand: Schema.Boolean,
    preview: optionalNumber,
    start: optionalNumber,
    collapsing: Schema.Boolean,
  }),
}).make({
  init: ({ props }) => ({ size: props.defaultSize, expand: props.defaultExpand, collapsing: false }),
  update: ($, msg) => {
    const { props: p, model: m } = $
    const current = p.size ?? m.size
    const clamp = (n: number) => Math.max(p.min, Math.min(p.max ?? Infinity, n))
    const commit = (size: number, start = current) =>
      $.evolve({ size: p.size ?? size, preview: undefined, start: undefined, collapsing: false }).emit(
        Events.Changed({ size, delta: size - start }),
      )
    switch (msg._tag) {
      case 'Toggle': {
        if (!p.expandable) return m
        const expand = !(p.expand ?? m.expand)
        return $.evolve({ expand: p.expand ?? expand }).emit(Events.Expanded({ expand }))
      }
      case 'Key':
        return commit(
          clamp(msg.key === 'Home' ? p.min : msg.key === 'End' ? (p.max ?? current) : current + msg.step),
        )
      case 'Reset':
        return commit(p.defaultSize)
      case 'Move': {
        const pixels = msg.start + msg.offset
        const collapsing = p.expandable && p.collapseThreshold !== undefined && pixels < p.collapseThreshold
        const size = collapsing ? msg.start : Math.round(clamp(pixels))
        return $.evolve({ start: msg.start, preview: size, collapsing }).emit(
          Events.Dragging({ size, delta: size - msg.start }),
        )
      }
      case 'Finish': {
        if (msg.cancel || m.preview === undefined)
          return $.evolve({ preview: undefined, start: undefined, collapsing: false })
        if (!m.collapsing) return commit(m.preview, m.start)
        return $.evolve({
          expand: p.expand ?? false,
          preview: undefined,
          start: undefined,
          collapsing: false,
        })
          .emit(Events.Expanded({ expand: false }))
          .emit(Events.Changed({ size: m.preview, delta: 0 }))
      }
    }
  },
  parts: (p, m) => ({
    gradient: p.id('seam'),
    ...p.props,
    axis: axes[p.props.placement],
    size: m.preview ?? p.props.size ?? m.size,
    expand: p.props.expand ?? m.expand,
    dragging: m.preview !== undefined,
    collapsing: m.collapsing,
    toggle: p.part('button', (b) => b.on('click', Msg.Toggle())),
    handle: p.part('div', (b) => b.onMount(Track())),
  }),
})
export type DraggablePanelParts = Component.Headless.Parts<typeof Panel>
interface Part {
  readonly className?: string
  readonly style?: Html.Style
}
interface Content<M> extends Part {
  readonly children?: View.Input<M>
}
export interface DraggablePanelRootProps<M> extends Part, Partial<typeof Props.Type> {
  readonly key?: string
  readonly backgroundColor?: string
  readonly mode?: 'fixed' | 'float'
  readonly view: (panel: DraggablePanelParts) => View.Input<M>
  readonly onExpandChange?: (expand: boolean) => NoInfer<M>
  readonly onSizeChange?: (size: number, delta: number) => NoInfer<M>
  readonly onSizeDragging?: (size: number, delta: number) => NoInfer<M>
}

export function DraggablePanelRoot<M>(h: Html.H<M>, o: DraggablePanelRootProps<M>) {
  const placement = o.placement ?? 'right'
  const axis = axes[placement]
  const min = Math.max(0, o.min ?? 0)
  return Panel(h, {
    key: o.key,
    props: {
      placement,
      min,
      max: o.max === undefined ? undefined : Math.max(min, o.max),
      defaultSize: o.defaultSize ?? (axis.vertical ? 180 : 280),
      size: o.size,
      defaultExpand: o.defaultExpand ?? true,
      expand: o.expand,
      expandable: o.expandable ?? true,
      collapseThreshold: o.collapseThreshold,
      showBorder: o.showBorder ?? true,
    },
    onEmit: {
      Expanded: (e) => o.onExpandChange?.(e.expand),
      Changed: (e) => o.onSizeChange?.(e.size, e.delta),
      Dragging: (e) => o.onSizeDragging?.(e.size, e.delta),
    },
    view: (p) =>
      h.aside
        .class('lobe-draggable-panel', c.root, o.mode === 'float' ? axis.float : c.fixed, o.className)
        .attrs({
          'data-placement': placement,
          'data-expand': String(p.expand),
          'data-expandable': String(p.expandable),
          'data-resizing': String(p.dragging),
        })
        .style({
          '--draggable-panel-bg': o.backgroundColor ?? 'transparent',
          flexDirection: axis.vertical ? 'column' : 'row',
          ...o.style,
        })
        .children(o.view(p)),
  })
}

export function DraggablePanelContent<M>(h: Html.H<M>, p: DraggablePanelParts, o: Content<M> = {}) {
  const { vertical, sign } = p.axis
  const extent = vertical ? 'height' : 'width'
  const cross = vertical ? 'width' : 'height'
  const open = p.expand && !p.collapsing
  return h.div
    .class('el-panel-clip', open && !p.dragging && p.size > 0 && 'el-panel-open')
    .attrs({ inert: !p.expand ? '' : undefined, 'data-drag': p.dragging ? '' : undefined })
    .style({
      [extent]: open ? `${p.size}px` : '0px',
      [cross]: '100%',
      flexDirection: vertical ? 'column' : 'row',
      justifyContent: sign > 0 ? 'flex-start' : 'flex-end',
    })
    .children(
      h.div
        .class('lobe-draggable-panel__content', c.content, o.className)
        .style({
          [extent]: `${p.size}px`,
          [cross]: '100%',
          transformOrigin: p.placement,
          transform: open ? 'none' : 'scale(.97)',
          ...o.style,
        })
        .children(o.children),
    )
}

export function DraggablePanelHandle<M>(
  h: Html.H<M>,
  p: DraggablePanelParts,
  o: Part & { wideArea?: boolean } = {},
) {
  if (!p.expand) return null
  return p
    .handle(h.div)
    .class(
      'lobe-draggable-panel__handle el-panel-handle',
      c.handle,
      p.axis.vertical ? c.handleHorizontal : c.handleVertical,
      o.className,
    )
    .attrs({
      role: 'separator',
      tabindex: '0',
      'aria-orientation': p.axis.vertical ? 'horizontal' : 'vertical',
      'aria-valuenow': String(p.size),
      'aria-valuetext': `${p.size} pixels`,
      'aria-valuemin': String(p.min),
      'aria-valuemax': p.max?.toString(),
      'data-border': String(p.showBorder),
      'data-placement': p.placement,
      'data-resizing': p.dragging ? 'true' : undefined,
      'data-narrow': o.wideArea === false ? '' : undefined,
    })
    .style({ [p.axis.inset]: 'calc(var(--draggable-panel-handle-size) / -2)', ...o.style })
}

export function DraggablePanelToggle<M>(
  h: Html.H<M>,
  p: DraggablePanelParts,
  o: Part & { showHandleWhenCollapsed?: boolean } = {},
) {
  if (!p.expandable) return null
  return h.div
    .class('lobe-draggable-panel__toggle', c.toggleRoot, p.axis.toggle, o.className)
    .attr('data-placement', p.placement)
    .style({ opacity: p.expand || o.showHandleWhenCollapsed ? '1' : '0', ...o.style })
    .children(
      p
        .toggle(h.button)
        .class(p.axis.vertical ? c.horizontalButton : c.toggleButton)
        .attrs({
          type: 'button',
          'aria-label': p.expand ? 'Collapse panel' : 'Expand panel',
          'aria-expanded': p.expand ? 'true' : 'false',
        })
        .children(
          h.svg
            .class(c.toggleSvg)
            .attrs({ viewBox: '0 0 34 34', width: '34', height: '34', fill: 'none' })
            .style({ '--seam-bend': String(p.axis.sign * (p.expand ? 1 : -1)) })
            .children(
              h.defs.children(
                h.linearGradient
                  .attrs({
                    id: p.gradient,
                    gradientUnits: 'userSpaceOnUse',
                    x1: '17',
                    x2: '17',
                    y1: '0',
                    y2: '34',
                  })
                  .children(
                    [0, 0.3, 0.7, 1].map((offset) => {
                      const edge = offset === 0 || offset === 1
                      return h.stop
                        .class(edge ? c.toggleStopEnd : c.toggleStopTip)
                        .attrs({
                          offset: String(offset),
                          'stop-opacity': edge && !(p.expand && p.showBorder) ? '0' : '1',
                        })
                    }),
                  ),
              ),
              h.g
                .attr('transform', p.axis.vertical ? 'rotate(90 17 17)' : undefined)
                .children(
                  h.path
                    .class(c.togglePath)
                    .attrs({
                      d: 'M17 0 Q17 6 16.22 7.32 L11.28 15.68 Q10.5 17 11.28 18.32 L16.22 26.68 Q17 28 17 34',
                      stroke: `url(#${p.gradient})`,
                      'stroke-width': '1.25',
                      'stroke-linecap': 'round',
                    }),
                ),
            ),
        ),
    )
}

function section<M>(h: Html.H<M>, name: 'container' | 'body' | 'footer', o: Content<M>) {
  return h.div
    .class(`lobe-draggable-panel__${name}`, c[name], o.className)
    .style({ ...(name === 'body' && { flex: '1' }), ...o.style })
    .children(o.children)
}
export const DraggablePanelContainer = <M>(h: Html.H<M>, o: Content<M> = {}) => section(h, 'container', o)
export const DraggablePanelBody = <M>(h: Html.H<M>, o: Content<M> = {}) => section(h, 'body', o)
export const DraggablePanelFooter = <M>(h: Html.H<M>, o: Content<M> = {}) => section(h, 'footer', o)
export function DraggablePanelHeader<M>(
  h: Html.H<M>,
  p: DraggablePanelParts,
  o: Part & { title?: View.Input<M>; extra?: View.Input<M>; onCollapse?: M } = {},
) {
  const button = h.button
    .class('el-action-icon')
    .attrs({
      type: 'button',
      'aria-label': 'Collapse panel',
      'data-size': 'small',
      'data-variant': 'borderless',
    })
  return h.div
    .class('lobe-draggable-panel__header', c.header, o.className)
    .style(o.style ?? {})
    .children(
      (o.onCollapse === undefined ? p.toggle(button) : button.on('click', o.onCollapse)).children(
        Icon(h, { icon: [['path', { d: 'm15 18-6-6 6-6' }]], size: 'small' }),
      ),
      o.title,
      o.extra,
    )
}

export interface DraggablePanelSize {
  readonly height?: number | string
  readonly width?: number | string
}
type Resize<M> = (delta: DraggablePanelSize, size: DraggablePanelSize) => NoInfer<M>
export interface DraggablePanelProps<M> extends Omit<
  DraggablePanelRootProps<M>,
  'view' | 'min' | 'max' | 'size' | 'defaultSize' | 'onSizeChange' | 'onSizeDragging'
> {
  readonly children?: View.Input<M>
  readonly defaultSize?: DraggablePanelSize
  readonly size?: DraggablePanelSize
  readonly minWidth?: number
  readonly maxWidth?: number
  readonly minHeight?: number
  readonly maxHeight?: number
  readonly showHandleWideArea?: boolean
  readonly showHandleWhenCollapsed?: boolean
  readonly classNames?: { content?: string }
  readonly styles?: { content?: Html.Style }
  readonly onSizeChange?: Resize<M>
  readonly onSizeDragging?: Resize<M>
}

export function DraggablePanel<M>(h: Html.H<M>, o: DraggablePanelProps<M>) {
  const vertical = axes[o.placement ?? 'right'].vertical
  const extent = (value?: DraggablePanelSize) => {
    const n = vertical ? value?.height : value?.width
    return typeof n === 'number' ? Math.max(0, n) : undefined
  }
  const adapt = (emit?: Resize<M>) =>
    emit &&
    ((size: number, delta: number) =>
      vertical
        ? emit({ height: delta, width: 0 }, { height: size, width: '100%' })
        : emit({ width: delta, height: 0 }, { width: size, height: '100%' }))
  return DraggablePanelRoot(h, {
    ...o,
    style: undefined,
    size: extent(o.size),
    defaultSize: extent(o.defaultSize),
    min: vertical ? o.minHeight : o.minWidth,
    max: vertical ? o.maxHeight : o.maxWidth,
    onSizeChange: adapt(o.onSizeChange),
    onSizeDragging: adapt(o.onSizeDragging),
    view: (p) => [
      DraggablePanelToggle(h, p, { showHandleWhenCollapsed: o.showHandleWhenCollapsed }),
      DraggablePanelContent(h, p, {
        className: o.classNames?.content,
        style: { ...o.styles?.content, ...o.style },
        children: o.children,
      }),
      DraggablePanelHandle(h, p, { wideArea: o.showHandleWideArea }),
    ],
  })
}
