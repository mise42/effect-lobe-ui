// Adapted from Lobe UI 6.31 FloatingPanel and FloatingSheet (MIT, see LICENSE.lobe-ui).
import { Effect, Queue, Schema, Stream } from 'effect'
import { Component, Mount, type View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { Dialog } from 'effect/ui/kit'
import { Icon } from '../actions'

type Length = number | string
const px = (v: Length) => (typeof v === 'number' ? `${v}px` : v)
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)
type Size = { width: number; height: number }
export type FloatingPanelPlacement = 'bottomLeft' | 'bottomRight' | 'topLeft' | 'topRight'
export type FloatingPanelOffset = Length | { x?: Length; y?: Length }
export interface FloatingPanelProps<M, R = never> {
  key?: string
  open: boolean
  trigger?: string
  onOpen?: M
  onClose: M
  afterClose?: M
  title?: View.Input<M, never>
  content?: View.Children<M, R>
  actions?: View.Children<M, R>
  footer?: View.Children<M, R>
  ariaLabel?: string
  className?: string
  closeLabel?: string
  closeIcon?: View.Input<M, never>
  closable?: boolean
  keyboard?: boolean
  mask?: boolean
  maskClosable?: boolean
  modal?: boolean
  placement?: FloatingPanelPlacement
  offset?: FloatingPanelOffset
  zIndex?: number
  width?: Length
  height?: Length
  minWidth?: number
  minHeight?: number
  maxWidth?: number
  maxHeight?: number
  resizable?: boolean
  onResize?: (size: Size) => M
  onResizeEnd?: (size: Size) => M
}

// Capture on the handle so dragging outside the surface needs no document listeners.
function drag(
  node: HTMLElement,
  start: (e: PointerEvent) => ((x: number, y: number, elapsed: number, end: boolean) => void) | undefined,
) {
  const controller = new AbortController()
  const { signal } = controller
  let origin: PointerEvent | undefined
  let move: ReturnType<typeof start>
  node.addEventListener(
    'pointerdown',
    (e) => {
      if (origin || !e.isPrimary || e.button !== 0) return
      move = start(e)
      if (!move) return
      e.preventDefault()
      origin = e
      node.setPointerCapture(e.pointerId)
    },
    { signal },
  )
  for (const type of ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    node.addEventListener(
      type,
      (e) => {
        if (!origin || e.pointerId !== origin.pointerId) return
        const cancel = type === 'pointercancel' || type === 'lostpointercapture'
        const end = type !== 'pointermove'
        move?.(
          cancel ? 0 : e.clientX - origin.clientX,
          cancel ? 0 : e.clientY - origin.clientY,
          e.timeStamp - origin.timeStamp,
          end,
        )
        if (end) origin = undefined
      },
      { signal },
    )
  }
  return () => controller.abort()
}

const Resize = Mount.makeStream(
  'FloatingPanelResize',
  {
    args: {
      minWidth: Schema.Number,
      minHeight: Schema.Number,
      maxWidth: Schema.optional(Schema.Number),
      maxHeight: Schema.optional(Schema.Number),
    },
  },
  (handle: HTMLElement, initial, changes) =>
    Stream.callback<{ size: Size; end: boolean }>((queue) =>
      Effect.gen(function* () {
        let bounds = initial
        yield* Effect.forkScoped(
          Stream.runForEach(changes, (next) =>
            Effect.sync(() => {
              bounds = next
            }),
          ),
        )
        const stop = drag(handle, () => {
          const panel = handle.parentElement!
          const edge = handle.dataset.floatingPanelResizeHandle!.toLowerCase()
          const dx = edge.includes('left') ? -1 : edge.includes('right') ? 1 : 0
          const dy = edge.includes('top') ? -1 : edge.includes('bottom') ? 1 : 0
          const { offsetWidth: w, offsetHeight: h } = panel
          const { minWidth, minHeight, maxWidth = innerWidth - 16, maxHeight = innerHeight - 16 } = bounds
          let moved = false
          return (x, y, _, end) => {
            if (!moved && !x && !y) return
            moved = true
            const width = clamp(w + dx * x, minWidth, Math.max(minWidth, maxWidth))
            const height = clamp(h + dy * y, minHeight, Math.max(minHeight, maxHeight))
            panel.style.setProperty('--fp-width', px(width))
            panel.style.setProperty('--fp-height', px(height))
            Queue.offerUnsafe(queue, { size: { width, height }, end })
          }
        })
        yield* Effect.addFinalizer(() => Effect.sync(stop))
      }),
    ),
)

export function FloatingPanel<M, R = never>(h: Html.H<M>, p: FloatingPanelProps<NoInfer<M>, R>) {
  const { placement = 'bottomRight', offset = 8, minWidth = 320, minHeight = 180, closable = true } = p
  const top = placement.startsWith('top'),
    left = placement.endsWith('Left')
  const x = px(typeof offset === 'object' ? (offset.x ?? 8) : offset)
  const y = px(typeof offset === 'object' ? (offset.y ?? 8) : offset)
  const vertical = top ? 'bottom' : 'top',
    horizontal = left ? 'right' : 'left'
  const handles = [vertical, horizontal, vertical + (left ? 'Right' : 'Left')]
  return Dialog(h, {
    key: p.key,
    props: { open: p.open, modal: p.modal ?? false, disablePointerDismissal: p.maskClosable === false },
    onEmit: {
      RequestedOpen: () => p.onOpen,
      RequestedClose: ({ reason }) =>
        (reason === 'escape-key' && p.keyboard === false) || reason === 'focus-out' ? undefined : p.onClose,
      Settled: ({ open }) => (open ? undefined : p.afterClose),
    },
    view: (d) =>
      h.div(
        p.trigger !== undefined && d.trigger(h.button.class('lobe-modal-button')).children(p.trigger),
        d.portal(h.div)?.children(
          p.mask && d.backdrop(h.div.class('lobe-modal-backdrop'))?.style({ zIndex: p.zIndex?.toString() }),
          d
            .viewport(h.div.class('lobe-fp-viewport'))
            .style({
              zIndex: p.zIndex?.toString(),
              alignItems: top ? 'flex-start' : 'flex-end',
              justifyContent: left ? 'flex-start' : 'flex-end',
              paddingInline: left ? `${x} 0` : `0 ${x}`,
              paddingBlock: top ? `${y} 0` : `0 ${y}`,
            })
            .children(
              d
                .initialFocus(d.popup(h.div.class(`lobe-modal-popup lobe-fp ${p.className ?? ''}`)))
                .attrs({ 'aria-label': p.ariaLabel, 'data-placement': placement })
                .style({
                  minWidth: px(minWidth),
                  minHeight: px(minHeight),
                  maxWidth: `var(--fp-width, ${px(p.width ?? 640)})`,
                  height: `var(--fp-height, ${px(p.height ?? 'auto')})`,
                })
                .children(
                  p.resizable !== false &&
                    handles.map((edge) =>
                      h.div
                        .key(edge)
                        .class('lobe-fp-resize')
                        .attrs({ 'aria-hidden': 'true', 'data-floating-panel-resize-handle': edge })
                        .onMount(
                          Resize({ minWidth, minHeight, maxWidth: p.maxWidth, maxHeight: p.maxHeight }).pipe(
                            Mount.map(
                              ({ size, end }) => (end ? p.onResizeEnd : p.onResize)?.(size) ?? Component.noop,
                            ),
                          ),
                        ),
                    ),
                  (p.title !== undefined || p.actions !== undefined || closable) &&
                    h.header(
                      p.title !== undefined ? d.title(h.h2).children(p.title) : h.span,
                      h.div
                        .class('lobe-floating-actions')
                        .children(
                          p.actions ?? [],
                          closable &&
                            d
                              .close(
                                h.button
                                  .class('lobe-modal-close')
                                  .attr('aria-label', p.closeLabel ?? 'Close'),
                              )
                              .children(
                                p.closeIcon ??
                                  Icon(h, { icon: [['path', { d: 'M18 6 6 18M6 6l12 12' }]], size: 16 }),
                              ),
                        ),
                    ),
                  h.div.class('lobe-fp-body').children(p.content ?? []),
                  p.footer !== undefined && h.footer.children(p.footer),
                ),
            ),
        ),
      ),
  })
}

const sheetArgs = {
  open: Schema.Boolean,
  mode: Schema.Literals(['overlay', 'inline']),
  dismissible: Schema.Boolean,
  closeThreshold: Schema.Number,
  minHeight: Schema.Number,
  maxHeight: Schema.Number,
  restingHeight: Schema.optional(Schema.Number),
  snapPoints: Schema.Array(Schema.Number),
  activeSnapPoint: Schema.optional(Schema.Number),
}
type SheetOptions = Schema.Struct.Type<typeof sheetArgs>
export interface FloatingSheetProps<M, R = never> extends Partial<SheetOptions> {
  open: boolean
  onClose: M
  onSnapPointChange?: (point: number) => M
  title?: View.Input<M, never>
  headerActions?: View.Children<M, R>
  content?: View.Children<M, R>
  variant?: 'embedded' | 'elevated'
  width?: Length
  className?: string
}

function heights(p: SheetOptions, available: number) {
  const resolve = (v: number) => (v > 0 && v <= 1 ? v * available : v)
  const min = resolve(p.minHeight),
    max = resolve(p.maxHeight)
  const bounded = (v: number) => clamp(resolve(v), min, max)
  const rest = bounded(p.restingHeight ?? p.minHeight)
  const points = [...new Set(p.snapPoints.map(bounded))].sort((a, b) => a - b)
  const initial = points.length
    ? p.activeSnapPoint === undefined
      ? points[0]
      : bounded(p.activeSnapPoint)
    : rest
  return { min, max, rest, points, initial, bounded }
}

const Sheet = Mount.makeStream('FloatingSheet', { args: sheetArgs }, (node: HTMLElement, initial, changes) =>
  Stream.callback<number | null>((queue) =>
    Effect.gen(function* () {
      const parent = node.parentElement!
      let p = initial,
        available = parent.clientHeight
      let opener = document.activeElement
      let height = 0
      const draw = (value: number) => {
        height = value
        node.style.height = px(value)
        node.style.marginBlockStart =
          p.mode === 'inline' ? px(Math.min(0, heights(p, available).rest - value)) : ''
      }
      const reset = () => draw(p.open ? heights(p, available).initial : 0)
      reset()
      const observer = new ResizeObserver(([entry]) => {
        if (available === entry.contentRect.height) return
        available = entry.contentRect.height
        if (!node.hasAttribute('data-dragging')) reset()
      })
      observer.observe(parent)
      const stop = drag(node.firstElementChild as HTMLElement, (e) => {
        if (!p.open || (e.target as Element).closest('[data-no-drag]')) return
        node.setAttribute('data-dragging', '')
        const start = height
        const { min, max, points, bounded } = heights(p, available)
        const low = points[0] ?? min,
          high = points.at(-1) ?? max
        const nearest = (v: number) => points.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a))
        return (_, y, elapsed, end) => {
          if (!node.hasAttribute('data-dragging')) return
          const raw = start - y
          if (!end) {
            if (!points.length) return draw(clamp(raw, 0, max))
            const bound = clamp(raw, low, high),
              delta = raw - bound
            return draw(Math.max(0, bound + Math.sign(delta) * 8 * Math.log1p(Math.abs(delta) / 8)))
          }
          node.removeAttribute('data-dragging')
          const index = points.length ? points.indexOf(nearest(start)) : 0
          const flick =
            points.length > 0 &&
            elapsed > 0 &&
            Math.abs(y) / elapsed > 0.4 &&
            Math.abs(y) < points[index] * 0.4
          if (p.dismissible && index === 0 && y > 0 && (flick || raw < low * p.closeThreshold)) {
            draw(start)
            Queue.offerUnsafe(queue, null)
          } else if (points.length) {
            const next = flick ? points[clamp(index - Math.sign(y), 0, points.length - 1)] : nearest(raw)
            draw(next)
            Queue.offerUnsafe(
              queue,
              p.snapPoints.find((v) => bounded(v) === next)!,
            )
          } else draw(clamp(raw, min, max))
        }
      })
      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          stop()
          observer.disconnect()
        }),
      )
      yield* Effect.forkScoped(
        Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            if (next.open && !p.open) opener = document.activeElement
            if (
              !next.open &&
              p.open &&
              node.contains(document.activeElement) &&
              opener instanceof HTMLElement
            )
              opener.focus({ preventScroll: true })
            const changed =
              next.open !== p.open || heights(next, available).initial !== heights(p, available).initial
            p = next
            if (changed) {
              node.removeAttribute('data-dragging')
              reset()
            } else draw(height)
          }),
        ),
      )
    }),
  ),
)

/** A non-modal sheet. Give its parent a definite height and position: relative for overlay mode. */
export function FloatingSheet<M, R = never>(h: Html.H<M>, p: FloatingSheetProps<NoInfer<M>, R>) {
  const {
    open,
    mode = 'overlay',
    variant = 'elevated',
    minHeight = 200,
    maxHeight = 0.8,
    dismissible = true,
    closeThreshold = 0.25,
    snapPoints = [],
    activeSnapPoint,
    restingHeight,
  } = p
  return h.div
    .class(`lobe-fs ${p.className ?? ''}`)
    .attrs({
      'data-floating-sheet': '',
      'data-state': open ? 'open' : 'closed',
      'data-mode': mode,
      'data-variant': variant,
      inert: open ? undefined : '',
    })
    .style({ width: px(p.width ?? '100%') })
    .onMount(
      Sheet({
        open,
        mode,
        minHeight,
        maxHeight,
        dismissible,
        closeThreshold,
        snapPoints,
        activeSnapPoint,
        restingHeight,
      }).pipe(
        Mount.map((point) => (point === null ? p.onClose : (p.onSnapPointChange?.(point) ?? Component.noop))),
      ),
    )
    .children(
      h.div
        .class('lobe-fs-header')
        .children(
          h.div.class('lobe-fs-handle'),
          h.div
            .class('lobe-fs-row')
            .children(
              h.div.children(p.title ?? ''),
              p.headerActions &&
                h.div.class('lobe-floating-actions').attr('data-no-drag', '').children(p.headerActions),
            ),
        ),
      h.div.class('lobe-fs-content').children(p.content ?? []),
    )
}
