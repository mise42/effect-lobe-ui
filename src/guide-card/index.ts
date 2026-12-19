// Lobe UI 6.31 GuideCard (MIT, see LICENSE.lobe-ui).
import { Schema } from 'effect'
import { UiSchema, View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { ActionIcon } from '../actions/index'
import { Flexbox, type FlexboxOptions } from '../layout/index'
import { classes as c } from '../../lib/styles/guide-card'

const text = Schema.optional(Schema.String)
const closeProps = Schema.Struct({
  title: text,
  label: text,
  className: text,
  disabled: Schema.optional(Schema.Boolean),
  size: Schema.optional(Schema.Literals(['small', 'middle', 'large'])),
})
const props = Schema.Struct({
  className: text,
  variant: Schema.Literals(['filled', 'outlined', 'borderless']),
  shadow: Schema.optional(Schema.Boolean),
  closable: Schema.optional(Schema.Boolean),
  closeIconProps: Schema.optional(closeProps),
  layout: Schema.declare((value): value is FlexboxOptions => typeof value === 'object' && value !== null),
})
const message = UiSchema.TaggedEnum({ Close: {} })
const events = UiSchema.TaggedEnum({ Close: {}, AfterClose: {} })
const Card = Html.component({
  name: 'GuideCard',
  props,
  slots: ['content', 'cover'],
  model: Schema.Struct({ closed: Schema.Boolean }),
  message,
  events,
}).make({
  init: () => ({ closed: false }),
  update: {
    Close: ($) =>
      $.model.closed || $.props.closeIconProps?.disabled
        ? $.model
        : $.evolve({ closed: true }).emit(events.Close()).emit(events.AfterClose()),
  },
  view: (h, { closed }) => {
    if (closed) return View.text('')
    const { className, variant, shadow, layout, closable = true, closeIconProps: close = {} } = h.props
    return Flexbox(
      h.div
        .class('lobe-guide-card effect-guide-card', c[variant], shadow && c.shadow, className)
        .attrs({ 'data-variant': variant, 'data-shadow': shadow ? '' : undefined }),
      layout,
    ).children(
      closable &&
        ActionIcon(h, {
          size: 'small',
          ...close,
          label: close.label ?? close.title ?? 'Close',
          icon: [['path', { d: 'M18 6 6 18M6 6l12 12' }]],
          onClick: message.Close(),
        }).class('lobe-guide-card__close', close.className),
      h.slots.cover,
      h.slots.content,
    )
  },
})

export interface GuideCardProps<Msg> extends Omit<FlexboxOptions, 'width' | 'height'> {
  readonly key?: string
  readonly title?: View.Input<Msg>
  readonly desc?: View.Input<Msg>
  readonly className?: string
  readonly variant?: typeof props.Type.variant
  readonly shadow?: boolean
  readonly closable?: boolean
  readonly closeIconProps?: typeof closeProps.Type
  readonly onClose?: Msg
  readonly afterClose?: Msg
  readonly cover?: string
  readonly alt?: string
  /** As in GuideCard, width and height apply to the cover, not the card. */
  readonly width?: number
  readonly height?: number
  readonly coverProps?: {
    readonly src?: string
    readonly alt?: string
    readonly width?: number | string
    readonly height?: number | string
    readonly loading?: 'lazy' | 'eager'
    readonly className?: string
    readonly style?: Html.Style
    readonly srcSet?: string
    readonly sizes?: string
    readonly priority?: boolean
  }
  readonly classNames?: Partial<Record<'content' | 'cover', string>>
  readonly styles?: Partial<Record<'content' | 'cover', Html.Style>>
}
export function GuideCard<Msg>(h: Html.H<Msg>, options: GuideCardProps<Msg> = {}) {
  const {
    key,
    title,
    desc,
    className,
    variant = 'filled',
    shadow,
    closable,
    closeIconProps,
    onClose,
    afterClose,
    cover,
    alt,
    width,
    height,
    coverProps: img = {},
    classNames,
    styles,
    ...layout
  } = options
  const content = Flexbox(h.div.class('lobe-guide-card__content', c.content, classNames?.content), {
    gap: 8,
    style: styles?.content,
  }).children(
    title && h.div.class('lobe-guide-card__title', c.title).children(title),
    desc && h.div.class('lobe-guide-card__desc', c.desc).children(desc),
  )
  const image = cover
    ? h.img
        .class(
          'lobe-img',
          img.className ?? Html.classNames('lobe-guide-card__cover', c.cover, classNames?.cover),
        )
        .attrs({
          src: img.src ?? cover,
          alt: img.alt ?? alt,
          width: (img.width ?? width)?.toString(),
          height: (img.height ?? height)?.toString(),
          loading: img.loading,
          srcset: img.srcSet,
          sizes: img.sizes,
          fetchpriority: img.priority ? 'high' : undefined,
        })
        .style(img.style ?? styles?.cover ?? {})
    : View.text('')
  return Card<Msg, never, { content: View.Node<Msg>; cover: View.Node<Msg> }>(h, {
    key,
    props: { className, variant, shadow, closable, closeIconProps, layout },
    slots: { content: View.toNode(content), cover: View.toNode(image) },
    onEmit: { Close: () => onClose, AfterClose: () => afterClose },
  })
}
