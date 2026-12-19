// Lobe UI 6.31 EntityCard (MIT, see LICENSE.lobe-ui).
import { Effect, Queue, Stream } from 'effect'
import { Component, Mount, type View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { Button } from 'effect/ui/kit'
import { classes as c } from '../../lib/styles/entity-card'

export type EntityCardBadgeColor =
  'default' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'discovery'
export type EntityCardActionVariant = 'solid' | 'soft' | 'outline' | 'ghost'
export interface EntityCardBadge<Msg> {
  readonly label: View.Input<Msg>
  readonly color?: EntityCardBadgeColor
}
export interface EntityCardAction<Msg> {
  readonly label: View.Input<Msg>
  readonly key?: string | number
  readonly href?: string
  readonly onClick?: Msg
  readonly variant?: EntityCardActionVariant
}
type Part = 'root' | 'image' | 'body' | 'title' | 'actions'
export interface EntityCardProps<Msg> {
  readonly title: View.Input<Msg>
  readonly subtitle?: View.Input<Msg>
  readonly description?: View.Input<Msg>
  readonly meta?: View.Input<Msg>
  readonly image?: View.Input<Msg>
  readonly imageAlt?: string
  readonly imageAspectRatio?: string
  readonly width?: number | string
  readonly layout?: 'horizontal' | 'vertical'
  readonly badge?: View.Input<Msg> | EntityCardBadge<Msg>
  readonly badgeRender?: (badge: Required<EntityCardBadge<Msg>>) => View.Input<Msg>
  readonly rating?: number
  readonly ratingCount?: number
  readonly href?: string
  readonly onClick?: Msg
  readonly actions?: readonly EntityCardAction<Msg>[]
  readonly onAction?: (action: EntityCardAction<Msg>, index: number) => Msg
  /** Render the supplied trigger to keep keyboard activation and URL handling. */
  readonly actionRender?: (
    action: EntityCardAction<Msg>,
    info: {
      index: number
      variant: EntityCardActionVariant
      button: ReturnType<typeof Button<Msg>>
    },
  ) => View.Input<Msg>
  readonly className?: string
  readonly style?: Html.Style
  readonly classNames?: Partial<Record<Part, string>>
  readonly styles?: Partial<Record<Part, Html.Style>>
}

// Open links synchronously within user activation. Native buttons already translate Enter/Space to clicks.
const activate = Mount.makeStream('EntityCard.Activate', {}, (root: HTMLElement) =>
  Stream.callback<number>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const controller = new AbortController()
        const { signal } = controller
        const run = (node: HTMLElement) => {
          if (node.dataset.href) window.open(node.dataset.href, '_blank', 'noopener,noreferrer')
          else Queue.offerUnsafe(queue, Number(node.dataset.action ?? -1))
        }
        root.addEventListener(
          'click',
          (event) => {
            const target = event.target as Element
            const button = target.closest<HTMLElement>('[data-entity-trigger]')
            if (button && root.contains(button)) {
              event.stopPropagation()
              run(button)
            } else if (root.hasAttribute('data-clickable')) run(root)
          },
          { signal },
        )
        root.addEventListener(
          'keydown',
          (event) => {
            if (event.target !== root || !root.hasAttribute('data-clickable')) return
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              run(root)
            }
          },
          { signal },
        )
        return controller
      }),
      (controller) => Effect.sync(() => controller.abort()),
    ),
  ),
)

export function EntityCard<Msg>(h: Html.H<Msg>, options: EntityCardProps<Msg>) {
  const {
    layout = 'vertical',
    width = '100%',
    image,
    imageAspectRatio = '4 / 3',
    title,
    subtitle,
    description,
    meta,
    badge,
    badgeRender,
    ratingCount,
    href,
    onClick,
    onAction,
    actionRender,
    classNames,
    styles,
  } = options
  const horizontal = layout === 'horizontal'
  const clickable = !!href || onClick !== undefined
  const actions = options.actions?.slice(0, 3) ?? []
  const rating = options.rating === undefined ? undefined : Math.min(5, Math.max(0, options.rating))
  const imageStyle = { aspectRatio: horizontal ? undefined : imageAspectRatio, ...styles?.image }
  const badgeNode = () => {
    if (!badge || typeof badge !== 'object' || !('label' in badge)) return badge
    const { label, color = 'default' } = badge
    if (badgeRender) return badgeRender({ label, color })
    const tone = {
      default: undefined,
      secondary: undefined,
      danger: 'error',
      discovery: 'purple',
      success: 'success',
      warning: 'warning',
      info: 'info',
    }[color]
    return h.span
      .class('lobe-entity-card__badge lobe-feedback-tag')
      .attrs({ 'data-color': tone, 'data-size': 'small', 'data-variant': 'filled' })
      .children(h.span.class('lobe-feedback-tag-text').children(label))
  }
  const pill = badgeNode()
  const root = h.div
    .class(
      'lobe-entity-card',
      clickable ? c[`${layout}Link`] : c[layout],
      options.className,
      classNames?.root,
    )
    .attrs({
      'data-layout': layout,
      'data-clickable': clickable ? '' : undefined,
      role: clickable ? 'link' : undefined,
      tabindex: clickable ? '0' : undefined,
      'data-href': onClick === undefined ? href : undefined,
    })
    .style({ width: typeof width === 'number' ? `${width}px` : width, ...options.style, ...styles?.root })
  const card =
    clickable || actions.length
      ? root.onMount(
          activate().pipe(
            Mount.map((index) => {
              if (index === -1) return onClick ?? Component.noop
              const action = actions[index]
              return action.onClick ?? onAction?.(action, index) ?? Component.noop
            }),
          ),
        )
      : root
  return card.children(
    typeof image === 'string'
      ? h.img
          .class('lobe-entity-card__image', horizontal ? c.square : c.image, classNames?.image)
          .attrs({
            src: image,
            alt: options.imageAlt ?? (typeof title === 'string' ? title : ''),
            loading: 'lazy',
          })
          .style(imageStyle)
      : image != null &&
          h.div
            .class('lobe-entity-card__image', horizontal ? c.squareSlot : c.slot, classNames?.image)
            .style(imageStyle)
            .children(image),
    h.div
      .class('lobe-entity-card__body', c.body, classNames?.body)
      .style(styles?.body ?? {})
      .children(
        (subtitle != null || (pill != null && pill !== false)) &&
          h.div
            .class('lobe-entity-card__head', c.head)
            .children(
              subtitle != null && h.span.class('lobe-entity-card__subtitle', c.subtitle).children(subtitle),
              pill,
            ),
        h.span
          .class('lobe-entity-card__title', c.title, classNames?.title)
          .style(styles?.title ?? {})
          .children(title),
        rating !== undefined &&
          h.span
            .class('lobe-entity-card__rating', c.rating)
            .attrs({ role: 'img', 'aria-label': `${rating} out of 5` })
            .children(
              h.span
                .class('lobe-entity-card__stars', c.stars)
                .attr('aria-hidden', 'true')
                .children(
                  Array.from({ length: 5 }, (_, i) => {
                    const filled = i < Math.round(rating)
                    return h.svg
                      .class(filled ? c.filled : c.empty)
                      .attrs({ viewBox: '0 0 24 24', 'data-filled': filled ? 'true' : undefined })
                      .children(
                        h.path.attr(
                          'd',
                          'M12 2.2l2.86 6.6 7.14.62-5.42 4.72 1.62 7.02L12 17.4l-6.2 3.76 1.62-7.02L2 9.42l7.14-.62z',
                        ),
                      )
                  }),
                ),
              h.span(rating.toFixed(1)),
              ratingCount !== undefined && h.span(`(${ratingCount})`),
            ),
        description != null &&
          h.span.class('lobe-entity-card__description', c.description).children(description),
        meta != null && h.span.class('lobe-entity-card__meta', c.meta).children(meta),
        actions.length > 0 &&
          h.div
            .class('lobe-entity-card__actions', c.actions, classNames?.actions)
            .style(styles?.actions ?? {})
            .children(
              ...actions.map((action, index) => {
                const variant = action.variant ?? (action.href || onAction ? 'outline' : 'ghost')
                const button = Button(h, { props: { type: 'button' } })
                  .key(String(action.key ?? index))
                  .attrs({
                    'data-entity-trigger': '',
                    'data-action': String(index),
                    'data-href': action.onClick === undefined ? action.href : undefined,
                  })
                return actionRender
                  ? actionRender(action, { index, variant, button })
                  : button
                      .class('lobe-entity-card__action lobe-button', c[variant])
                      .attrs({ 'data-size': 'small', 'data-variant': variant })
                      .children(action.label)
              }),
            ),
      ),
  )
}
