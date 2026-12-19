import { Html } from 'effect/ui/html'
import { ToastProvider, Tooltip as KitTooltip, TooltipProvider, type ToastItem } from 'effect/ui/kit'
import { View } from 'effect/ui'
import { Icon, placements, type IconNode, type PopoverPlacement } from '../actions/index'

type TriggerTag = 'button' | 'a' | 'div' | 'span'
type TooltipTrigger<Msg, Tags extends TriggerTag = TriggerTag> = {
  [Tag in Tags]: Html.Element<Msg, never, Html.EventsOf<Tag>, HTMLElementTagNameMap[Tag], Tag>
}[Tags]

function nativeTrigger<Msg>(element: TooltipTrigger<Msg>): element is TooltipTrigger<Msg, 'button' | 'a'> {
  return element.tag === 'button' || element.tag === 'a'
}

/**
 * A controlled tooltip (Lobe `Tooltip` with `open` and `onOpenChange`). It opens
 * after the pointer rests `openDelay` ms on the trigger, or at once on keyboard
 * focus, and asks to close on leave, blur, activation, Escape or an outside
 * press. The parent owns `open`; one Model field such as
 * `tip: 'save' | 'undo' | null` serves a whole toolbar.
 *
 * The tooltip is a visual label only. Give the trigger its own accessible name,
 * or pass `describesTrigger` when the title adds to that name.
 */
export function Tooltip<Msg, const C extends View.Children<Msg> = []>(
  h: Html.H<Msg>,
  options: {
    readonly open: boolean
    readonly onOpenChange: (open: boolean) => NoInfer<Msg>
    readonly title: C
    readonly trigger: TooltipTrigger<Msg>
    readonly placement?: PopoverPlacement
    readonly arrow?: boolean
    readonly disabled?: boolean
    /** Lobe's defaults: 400 ms to open, 100 ms to close. */
    readonly openDelay?: number
    readonly closeDelay?: number
    readonly describesTrigger?: boolean
    readonly className?: string
    /** Tells apart several tooltips drawn in one view. */
    readonly key?: string
  },
) {
  const placement = options.placement ?? 'top'
  const [side, align] = placements[placement]
  return KitTooltip(h, {
    key: options.key,
    props: {
      open: options.open && !options.disabled,
      disabled: options.disabled,
      delay: options.openDelay ?? 400,
      closeDelay: options.closeDelay ?? 100,
      describesTrigger: options.describesTrigger,
      side,
      align,
      sideOffset: options.arrow ? 8 : 6,
      collisionPadding: 8,
    },
    onEmit: {
      RequestedOpen: () => options.onOpenChange(true),
      RequestedClose: () => options.onOpenChange(false),
    },
    view: (tooltip) => {
      const element = options.trigger.class('el-tooltip-trigger')
      // Kit accepts buttons and links. Apply the link part's attributes and owned
      // events to a layout element without adding a link, tab stop or wrapper.
      const trigger = () => {
        if (nativeTrigger(element)) return tooltip.trigger(element)
        const part = tooltip.trigger(h.a)
        return View.withFields(element, {
          elementAttrs: { ...element.elementAttrs, ...part.elementAttrs },
          owned: [...element.owned, ...part.owned],
        })
      }
      return h.span
        .class('el-tooltip-root')
        .children(
          trigger(),
          tooltip
            .positioner(h.div.class('el-tooltip-positioner').attr('data-placement', placement))
            .children(
              tooltip
                .popup(h.div.class(Html.classNames('el-tooltip', options.className)))
                .children(
                  options.arrow &&
                    tooltip
                      .arrow(h.div.class('el-tooltip-arrow'))
                      .children(
                        h.svg
                          .attrs({ viewBox: '0 0 12 6', 'aria-hidden': 'true' })
                          .children(
                            h.path.attrs({ d: 'M0 6L6 0L12 6Z', class: 'el-tooltip-arrow-fill' }),
                            h.path.attrs({ d: 'M0 6L6 0L12 6', class: 'el-tooltip-arrow-stroke' }),
                          ),
                      ),
                  h.div.class('el-tooltip-content').children(...options.title),
                ),
            ),
        )
    },
  })
}

/**
 * Lobe `TooltipGroup`: once one tooltip below has opened, hovering another
 * opens it without the delay, and only one shows at a time.
 */
export function TooltipGroup<Msg, const C extends View.Children<Msg>>(
  h: Html.H<Msg>,
  options: { readonly content: C; readonly timeout?: number },
) {
  return TooltipProvider(h, {
    props: { timeout: options.timeout },
    view: () => h.span.class('el-tooltip-group').children(...options.content),
  })
}

export type ToastType = 'success' | 'info' | 'warning' | 'error' | 'loading' | 'default'
export type ToastPosition = 'top' | 'top-left' | 'top-right' | 'bottom' | 'bottom-left' | 'bottom-right'

export interface ToastOptions {
  /** Picked by the sender, such as `save-${id}`, so `toast.update` and `toast.dismiss` can name it. */
  readonly id: string
  readonly title?: string
  readonly description?: string
  /** Milliseconds before it closes; `0` keeps it. The host's `duration` when left out. */
  readonly duration?: number
  /** `'high'` announces it at once to screen readers. */
  readonly priority?: 'low' | 'high'
}

const add = (type: ToastType, { duration, ...rest }: ToastOptions) => ({
  _tag: 'RequestedAdd' as const,
  toast: { ...rest, type, timeout: type === 'loading' ? (duration ?? 0) : duration },
})
const typed = (type: ToastType) => (options: ToastOptions) => add(type, options)

/**
 * Lobe's `toast` API as requests for the `ToastHost` above the sender:
 * `$.send(ToastProvider, toast.success({ id: 'saved', title: '已保存' }))`,
 * with `ToastProvider` from `effect/ui/kit`. A toast with an `id` that shows
 * is replaced in place and its timer starts again. A loading toast stays until
 * an update gives it another type.
 */
export const toast = {
  show: (options: ToastOptions & { readonly type?: ToastType }) => add(options.type ?? 'default', options),
  success: typed('success'),
  info: typed('info'),
  warning: typed('warning'),
  error: typed('error'),
  loading: typed('loading'),
  update: (
    id: string,
    { duration, ...changes }: Partial<Omit<ToastOptions, 'id'>> & { readonly type?: ToastType },
  ) => ({
    _tag: 'RequestedUpdate' as const,
    id,
    ...changes,
    ...(duration === undefined ? {} : { timeout: duration }),
  }),
  dismiss: (id: string) => ({ _tag: 'RequestedClose' as const, id }),
}

// Lucide 1.94 icon data (ISC), the icons Lobe's Toast draws for each type.
const circle: IconNode = [['circle', { cx: '12', cy: '12', r: '10' }]]
const typeIcons: Record<ToastType, IconNode> = {
  default: [...circle, ['path', { d: 'M12 16v-4' }], ['path', { d: 'M12 8h.01' }]],
  info: [...circle, ['path', { d: 'M12 16v-4' }], ['path', { d: 'M12 8h.01' }]],
  error: [...circle, ['path', { d: 'm15 9-6 6' }], ['path', { d: 'm9 9 6 6' }]],
  success: [
    ['path', { d: 'M21.801 10A10 10 0 1 1 17 3.335' }],
    ['path', { d: 'm9 11 3 3L22 4' }],
  ],
  warning: [
    ['path', { d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3' }],
    ['path', { d: 'M12 9v4' }],
    ['path', { d: 'M12 17h.01' }],
  ],
  loading: [['path', { d: 'M21 12a9 9 0 1 1-6.219-8.56' }]],
}
const close: IconNode = [
  ['path', { d: 'M18 6 6 18' }],
  ['path', { d: 'm6 6 12 12' }],
]

/**
 * The toast stack (Lobe `ToastHost`), drawn around the app content it serves.
 * Components inside `content` post with `$.send(ToastProvider, toast.success(...))`;
 * the component that draws the host can't post to it. Hovering or focusing the
 * stack expands it and pauses every timer; F6 moves focus into it, Escape closes
 * the focused toast. Toasts past `limit` wait, hidden and inert, until newer ones close.
 */
export function ToastHost<Msg, const C extends View.Children<Msg>>(
  h: Html.H<Msg>,
  options: {
    readonly content: C
    /** Lobe's defaults: bottom-right, 5 toasts, 5000 ms, swipe down or right. */
    readonly position?: ToastPosition
    readonly limit?: number
    readonly duration?: number
    readonly swipeDirections?: ReadonlyArray<'up' | 'down' | 'left' | 'right'>
    /** `false` places the stack inside the nearest positioned ancestor instead of the top layer. */
    readonly topLayer?: boolean
    readonly label?: string
    readonly closeLabel?: string
    /** The user closed a toast, or its time ran out; `toast.dismiss` reports nothing. */
    readonly onDismissed?: (id: string) => NoInfer<Msg> | undefined
  },
) {
  const position = options.position ?? 'bottom-right'
  const closeLabel = options.closeLabel ?? 'Close'
  return ToastProvider(h, {
    props: {
      limit: options.limit ?? 5,
      timeout: options.duration ?? 5000,
      topLayer: options.topLayer,
      swipeDirections: options.swipeDirections ?? ['down', 'right'],
    },
    onEmit: { Dismissed: ({ id }) => options.onDismissed?.(id) },
    view: (parts) => {
      const item = (t: ToastItem) => {
        const type = (t.type ?? 'default') as ToastType
        const closeButton = parts
          .close({ element: h.button.class('el-toast-close').attr('aria-label', closeLabel), toast: t })
          .children(Icon(h, { icon: close, size: 14 }))
        return parts
          .root({ element: h.div.class('el-toast').attr('data-position', position), toast: t })
          .children(
            parts.content({ element: h.div.class('el-toast-content'), toast: t }).children(
              h.div.class('el-toast-body').children(
                h.div
                  .class('el-toast-icon')
                  .children(
                    Icon(h, {
                      icon: typeIcons[type] ?? typeIcons.default,
                      size: 18,
                      spin: type === 'loading',
                    }),
                  ),
                h.div.class('el-toast-main').children(
                  t.title
                    ? [
                        h.div
                          .class('el-toast-title-row')
                          .children(
                            parts
                              .title({ element: h.div.class('el-toast-title'), toast: t })
                              .children(t.title),
                            closeButton,
                          ),
                        t.description &&
                          parts
                            .description({ element: h.div.class('el-toast-description'), toast: t })
                            .children(t.description),
                      ]
                    : h.div.class('el-toast-title-row').children(
                        parts
                          .description({
                            element: h.div.class('el-toast-description').attr('data-standalone', 'true'),
                            toast: t,
                          })
                          .children(t.description ?? ''),
                        closeButton,
                      ),
                ),
              ),
            ),
          )
      }
      return h.div
        .class('el-toast-host')
        .children(
          ...options.content,
          parts
            .viewport(
              h.div
                .class('el-toast-viewport')
                .attrs({ 'data-position': position, 'aria-label': options.label ?? 'Notifications' }),
            )
            .children(parts.toasts.map(item)),
        )
    },
  })
}
