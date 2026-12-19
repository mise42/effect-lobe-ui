import { Effect, Queue, Schema, Stream } from 'effect'
import { Command, Mount, UiSchema, View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { classes } from '../../lib/styles/side-nav'
import { Icon } from '../actions/index'
import { Flexbox, type FlexboxOptions } from '../layout/index'

export interface SideNavProps<M> extends FlexboxOptions {
  readonly className?: string
  readonly avatar?: View.Input<M>
  readonly topActions?: View.Input<M>
  readonly bottomActions: View.Input<M>
}

export function SideNav<M>(h: Html.H<M>, options: SideNavProps<M>) {
  const { avatar, topActions, bottomActions, className, ...layout } = options
  const stack = (part: string, gap: number) =>
    Flexbox(h.div.class(`lobe-side-nav__${part}`), { align: 'center', direction: 'vertical', gap })
  return Flexbox(h.div.class('lobe-side-nav', classes.rail, className), {
    align: 'center',
    flex: 'none',
    justify: 'space-between',
    ...layout,
  }).children(
    stack('top', 12).children(avatar, stack('top-actions', 8).children(topActions)),
    stack('bottom-actions', 4).children(bottomActions),
  )
}

const flag = Schema.optional(Schema.Boolean)
const size = Schema.optional(Schema.Number)
const text = Schema.optional(Schema.String)
const parts = Schema.Struct({
  container: text,
  content: text,
  header: text,
  body: text,
  footer: text,
  handle: text,
})
const Props = Schema.Struct({
  defaultExpand: flag,
  expand: flag,
  expandable: flag,
  resizable: flag,
  defaultWidth: size,
  width: size,
  minWidth: size,
  maxWidth: size,
  placement: Schema.optional(Schema.Literals(['left', 'right'])),
  showHandle: flag,
  showHandleHighlight: flag,
  showHandleWhenCollapsed: flag,
  showBorder: flag,
  backgroundColor: text,
  className: text,
  style: text,
  classNames: Schema.optional(parts),
  styles: Schema.optional(parts),
})
const resize = { width: Schema.Number, delta: Schema.Number }
const Msg = UiSchema.TaggedEnum({
  Toggle: {},
  Sync: {},
  Swap: {},
  End: {},
  Start: {},
  Cancel: {},
  Drag: { ...resize, complete: Schema.Boolean },
})
const Events = UiSchema.TaggedEnum({ Expand: { expand: Schema.Boolean }, Dragging: resize, Changed: resize })
const swap = Command.make('SideNav.Swap', { mode: 'switch' }, () => Effect.as(Effect.sleep(200), Msg.Swap()))
const end = Command.make('SideNav.End', { mode: 'switch' }, () => Effect.as(Effect.sleep(300), Msg.End()))

const track = Mount.makeStream('SideNav.Resize', {}, (node: HTMLElement) =>
  Stream.callback<typeof Msg.Type>((queue) => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    let start = 0,
      origin = 0,
      direction = 1,
      min = 0,
      max = Infinity
    node.addEventListener(
      'pointerdown',
      (e) => {
        if (!e.isPrimary || e.button !== 0) return
        // WebKit can start a native drag on the second gesture and stop sending pointer moves.
        e.preventDefault()
        const panel = node.parentElement!
        start = panel.offsetWidth
        origin = e.clientX
        direction = panel.parentElement!.dataset.placement === 'right' ? -1 : 1
        min = parseFloat(panel.style.minWidth)
        max = parseFloat(panel.style.maxWidth) || Infinity
        node.setPointerCapture(e.pointerId)
        Queue.offerUnsafe(queue, Msg.Start())
      },
      options,
    )
    const move = (e: PointerEvent) => {
      if (!node.hasPointerCapture(e.pointerId)) return
      const width = Math.max(min, Math.min(max, Math.round(start + direction * (e.clientX - origin))))
      Queue.offerUnsafe(queue, Msg.Drag({ width, delta: width - start, complete: e.type === 'pointerup' }))
    }
    node.addEventListener('pointermove', move, options)
    node.addEventListener('pointerup', move, options)
    node.addEventListener('lostpointercapture', () => Queue.offerUnsafe(queue, Msg.Cancel()), options)
    return Effect.addFinalizer(() => Effect.sync(() => controller.abort()))
  }),
)

const base = 'lobe-draggable-side-nav'
const Panel = Html.component({
  name: 'DraggableSideNav',
  props: Props,
  message: Msg,
  events: Events,
  slots: ['expanded', 'collapsed'],
  model: Schema.Struct({
    expanded: Schema.Boolean,
    renderExpanded: Schema.Boolean,
    animating: Schema.Boolean,
    width: Schema.Number,
    drag: Schema.NullOr(Schema.Number),
  }),
}).make({
  init: ({ props }) => {
    const expanded = props.expand ?? props.defaultExpand ?? true
    return {
      expanded,
      renderExpanded: expanded,
      width: props.width ?? props.defaultWidth ?? 280,
      drag: null,
      animating: false,
    }
  },
  onPropsChange: (p, prev) =>
    p.expand !== prev.expand || p.resizable !== prev.resizable ? Msg.Sync() : undefined,
  update: {
    Sync: ($) => {
      const expanded = $.props.expand ?? $.model.expanded
      if (expanded === $.model.expanded) return $.evolve({ drag: null })
      return $.evolve({ expanded, renderExpanded: true, animating: true, drag: null }).run(
        swap.make(),
        end.make(),
      )
    },
    Toggle: ($) => {
      if ($.model.animating || $.model.drag !== null || $.props.expandable === false) return $.model
      const expanded = !$.model.expanded
      const event = Events.Expand({ expand: expanded })
      if ($.props.expand !== undefined) return $.emit(event)
      return $.evolve({ expanded, renderExpanded: true, animating: true })
        .run(swap.make(), end.make())
        .emit(event)
    },
    Swap: ($) => $.evolve({ renderExpanded: $.model.expanded }),
    End: ($) => $.evolve({ animating: false }),
    Start: ($) =>
      $.model.animating
        ? $.model
        : $.evolve({ drag: $.model.expanded ? ($.props.width ?? $.model.width) : ($.props.minWidth ?? 64) }),
    Cancel: ($) => $.evolve({ drag: null }),
    Drag: ($, { width, delta, complete }) => {
      if ($.model.drag === null) return $.model
      if (!complete) return $.evolve({ drag: width }).emit(Events.Dragging({ width, delta }))
      const min = $.props.minWidth ?? 64
      const threshold = min + (($.props.width ?? $.model.width) - min) / 3
      const expanded = $.props.expandable === false ? $.model.expanded : width > min && width >= threshold
      const changed = Events.Changed({ width, delta })
      const next = $.evolve({ drag: null, width: expanded ? width : $.model.width })
      if (expanded === $.model.expanded) return next.emit(changed)
      const event = Events.Expand({ expand: expanded })
      if ($.props.expand !== undefined) return next.emit(event, changed)
      return next
        .evolve({ expanded, renderExpanded: true, animating: true })
        .run(swap.make(), end.make())
        .emit(event, changed)
    },
  },
  view: (h, m) => {
    const {
      placement = 'left',
      minWidth = 64,
      maxWidth,
      classNames,
      styles,
      showHandleWhenCollapsed,
    } = h.props
    const edge = classes[placement]
    const left = placement === 'left'
    const width = m.drag ?? (m.expanded ? (h.props.width ?? m.width) : minWidth)
    const transition = m.animating ? 'width 300ms cubic-bezier(0.22,1,0.36,1)' : 'none'
    return h.aside
      .class(base, 'effect-side-nav')
      .attrs({ 'data-expanded': m.expanded ? '' : undefined, 'data-placement': placement })
      .children(
        h.div
          .class(`${base}__container`, classes.container, classNames?.container, h.props.className)
          .attr(
            'style',
            `width:${width}px;min-width:${minWidth}px;max-width:${maxWidth == null ? 'none' : maxWidth + 'px'};${styles?.container ?? ''};${h.props.style ?? ''};transition:${transition}`,
          )
          .children(
            h.props.expandable !== false &&
              h.props.showHandle !== false &&
              h.div
                .class(`${base}__toggle`, edge.toggle)
                .attr('data-visible', !m.expanded && showHandleWhenCollapsed ? '' : undefined)
                .children(
                  h.button
                    .class('lobe-flex', 'lobe-center', `${base}__handle`, edge.handle, classNames?.handle)
                    .attrs({
                      type: 'button',
                      'aria-label': 'Toggle navigation',
                      'aria-expanded': m.expanded ? 'true' : 'false',
                      style: `--lobe-flex-justify:center;--lobe-flex-align:center;${styles?.handle ?? ''}`,
                    })
                    .on('click', Msg.Toggle())
                    .children(
                      h.div
                        .class(`${base}__handle-icon`)
                        .style({
                          marginLeft: left ? '0' : '4px',
                          marginRight: left ? '4px' : '0',
                          transform: m.expanded ? 'none' : 'rotate(180deg)',
                        })
                        .children(
                          Icon(h, {
                            className: classes.icon,
                            size: 16,
                            icon: [['path', { d: left ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6' }]],
                          }),
                        ),
                    ),
                ),
            m.renderExpanded ? h.slots.expanded : h.slots.collapsed,
            h.props.resizable !== false &&
              h.div
                .class(`${base}__resize-handle`, h.props.showHandleHighlight ? edge.highlight : edge.resize)
                .onMount(track()),
          ),
      )
  },
})

type Render<M> = (expanded: boolean) => View.Input<M>
type Resize<M> = (delta: { width: number; height: number }, width: number) => NoInfer<M>
export type DraggableSideNavProps<M> = typeof Props.Type & {
  readonly key?: string
  readonly header?: View.Input<M> | Render<M>
  readonly body: Render<M>
  readonly footer?: View.Input<M> | Render<M>
  readonly onExpandChange?: (expand: boolean) => NoInfer<M>
  readonly onWidthDragging?: Resize<M>
  readonly onWidthChange?: Resize<M>
}

export function DraggableSideNav<M>(h: Html.H<M>, options: DraggableSideNavProps<M>) {
  const { key, header, body, footer, onExpandChange, onWidthDragging, onWidthChange, ...props } = options
  const { styles, classNames, backgroundColor } = props
  const content = (expanded: boolean) => {
    const part = (name: 'header' | 'body' | 'footer', value: View.Input<M> | Render<M>) => {
      const child = typeof value === 'function' ? value(expanded) : value
      return (
        (name === 'body' || !!child) &&
        h.div
          .class(`${base}__${name}`, classes[name], name === 'body' && `${base}-body`, classNames?.[name])
          .attr('style', styles?.[name])
          .children(child)
      )
    }
    return View.toNode<M, never>(
      h.div
        .class(
          'lobe-flex',
          `${base}__content`,
          props.showBorder === false ? classes.borderless : classes.content,
          classNames?.content,
        )
        .attr(
          'style',
          `${backgroundColor ? `--draggable-side-nav-bg:${backgroundColor};` : ''}${styles?.content ?? ''}`,
        )
        .children(part('header', header), part('body', body), part('footer', footer)),
    )
  }
  const slots = { expanded: content(true), collapsed: content(false) }
  return Panel<M, never, typeof slots>(h, {
    key,
    props,
    slots,
    onEmit: {
      Expand: ({ expand }) => onExpandChange?.(expand),
      Dragging: ({ width, delta }) => onWidthDragging?.({ width: delta, height: 0 }, width),
      Changed: ({ width, delta }) => onWidthChange?.({ width: delta, height: 0 }, width),
    },
  })
}
