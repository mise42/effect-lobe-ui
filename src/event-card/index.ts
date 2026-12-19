// Lobe UI 6.31 EventCard (MIT, see LICENSE.lobe-ui).
import { Schema } from 'effect'
import { UiSchema, View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Button } from 'effect/ui/kit'
import { Icon, type IconNode } from '../actions/index'
import { Tag } from '../feedback/index'
import { classes as controls } from '../../lib/styles/controls'
import { classes as c } from '../../lib/styles/event-card'

type Part = 'root' | 'cover' | 'body' | 'date' | 'footer'
export type EventCardClassNames = Partial<Record<Part, string>>
export type EventCardStyles = Partial<Record<Part, Html.Style>>
export interface EventCardTexts {
  readonly date?: string
  readonly going?: string
  readonly hostedBy?: string
}
export interface EventCardAction<Msg> {
  readonly label: View.Input<Msg>
  readonly onClick: Msg
}
export interface EventCardProps<Msg = never> {
  /** Distinguishes cover state when rendering multiple cards. */
  readonly key?: string
  readonly title: View.Input<Msg>
  readonly date: string
  readonly locale?: string
  readonly time?: View.Input<Msg>
  readonly venue?: View.Input<Msg>
  readonly host?: View.Input<Msg>
  readonly description?: View.Input<Msg>
  readonly image?: string
  readonly tags?: readonly string[]
  readonly tagRender?: (tag: string, index: number) => View.Input<Msg>
  readonly attendees?: number
  readonly actionLabel?: View.Input<Msg>
  readonly onAction?: NoInfer<Msg>
  readonly actionRender?: (action: EventCardAction<Msg>) => View.Input<Msg>
  readonly texts?: EventCardTexts
  readonly className?: string
  readonly classNames?: EventCardClassNames
  readonly style?: Html.Style
  readonly styles?: EventCardStyles
}

// Lucide 1.94 Clock, MapPin and Users (ISC).
const icons: Record<'time' | 'venue' | 'host', IconNode> = {
  time: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', { d: 'M12 6v6l4 2' }],
  ],
  venue: [
    [
      'path',
      {
        d: 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0',
      },
    ],
    ['circle', { cx: 12, cy: 10, r: 3 }],
  ],
  host: [
    [
      'path',
      { d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3.128a4 4 0 0 1 0 7.744M22 21v-2a4 4 0 0 0-3-3.87' },
    ],
    ['circle', { cx: 9, cy: 7, r: 4 }],
  ],
}

const message = UiSchema.TaggedEnum({ Failed: { src: Schema.String } })
const CoverImage = Html.component({
  name: 'EventCard.CoverImage',
  props: Schema.Struct({ src: Schema.String, alt: Schema.String }),
  model: Schema.Struct({ failed: Schema.String }),
  message,
}).make({
  init: () => ({ failed: '' }),
  update: { Failed: ($, { src }) => $.evolve({ failed: src }) },
  view: (h, { failed }) => {
    const { src, alt } = h.props
    return failed === src
      ? View.text('')
      : h.img.key(src).class(c.img).attrs({ src, alt, loading: 'lazy' }).on('error', message.Failed({ src }))
  },
})

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function EventCard<Msg>(h: Html.H<Msg>, options: EventCardProps<Msg>) {
  const {
    date,
    title,
    image,
    locale = 'en-US',
    time,
    venue,
    host,
    description,
    attendees,
    onAction,
    actionRender,
    tagRender,
    texts,
    styles,
    classNames,
  } = options
  const local = parseDate(date)
  const line = [!local && date, time].filter(Boolean)
  const tags = options.tags?.filter((tag) => typeof tag === 'string' && tag) ?? []
  const hasCount = attendees !== undefined && Number.isFinite(attendees)
  const label = options.actionLabel ?? 'RSVP'
  const part = (key: Part) =>
    h.div
      .class(
        key === 'root' ? 'lobe-event-card' : `lobe-event-card__${key}`,
        key === 'body' ? (image ? c.covered : c.plain) : c[key],
        key === 'root' && options.className,
        classNames?.[key],
      )
      .style({ ...(key === 'root' ? options.style : undefined), ...styles?.[key] })
  const row = (name: keyof typeof icons, content: View.Input<Msg>) =>
    h.span
      .class(`lobe-event-card__${name}`, c.metaRow)
      .children(
        Icon(h, { icon: icons[name], size: 14 }).style({ flexShrink: '0' }),
        name === 'time' ? content : h.span.class(c.truncate).children(content),
      )
  return part('root').children(
    image &&
      part('cover').children(
        CoverImage(h, {
          key: options.key,
          props: { src: image, alt: typeof title === 'string' ? title : '' },
        }),
        h.div.class(c.coverFade),
      ),
    part('body').children(
      part('date').children(
        h.span
          .class('lobe-event-card__month', c.month)
          .children(local ? local.toLocaleDateString(locale, { month: 'short' }) : (texts?.date ?? 'Date')),
        h.span.class('lobe-event-card__day', c.day).children(local ? String(local.getDate()) : '?'),
        h.span
          .class('lobe-event-card__weekday', c.weekday)
          .children(local?.toLocaleDateString(locale, { weekday: 'short' })),
      ),
      h.div.class(image ? c.inset : c.main).children(
        h.span.class('lobe-event-card__title', c.title).children(title),
        h.div.class('lobe-event-card__meta', c.meta).children(
          line.length > 0 &&
            row(
              'time',
              line.map((item, i) => h.span.children(i ? ', ' : null, item)),
            ),
          venue && row('venue', venue),
          host &&
            row(
              'host',
              typeof host === 'string'
                ? (texts?.hostedBy ?? 'Hosted by {host}').replace('{host}', host)
                : host,
            ),
        ),
      ),
    ),
    description && h.p.class('lobe-event-card__description', c.description).children(description),
    tags.length > 0 &&
      h.div
        .class('lobe-event-card__tags', c.tags)
        .children(
          ...tags.map((tag, i) =>
            tagRender ? tagRender(tag, i) : Tag(h, { label: tag }).class('lobe-event-card__tag'),
          ),
        ),
    (hasCount || onAction !== undefined) &&
      part('footer').children(
        hasCount
          ? h.span.class('lobe-event-card__attendees', c.attendees).children(
              h.span
                .class(c.dots)
                .attr('aria-hidden', 'true')
                .children(c.gradients.map((cls) => h.span.class(cls))),
              (texts?.going ?? '{count} going').replace('{count}', attendees.toLocaleString(locale)),
            )
          : h.span(),
        onAction !== undefined &&
          (actionRender
            ? actionRender({ label, onClick: onAction })
            : Button(h, { props: { type: 'button' }, onPress: onAction })
                .class('lobe-event-card__action', controls.buttonVariants.primary)
                .attrs({ 'data-variant': 'primary', 'data-size': 'middle', 'data-shape': 'default' })
                .children(label)),
      ),
  )
}
