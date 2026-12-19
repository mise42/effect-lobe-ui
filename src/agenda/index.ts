// Lobe UI 6.31 Agenda (MIT, see LICENSE.lobe-ui).
import type { View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { Icon, type IconNode } from '../actions/index'
import { classes as c } from '../../lib/styles/agenda'

export type AgendaTone = 'accent' | 'default' | 'info' | 'positive' | 'negative' | 'warning'
export interface AgendaEvent<Msg = never> {
  readonly title: View.Input<Msg>
  readonly description?: View.Input<Msg>
  readonly location?: View.Input<Msg>
  readonly speaker?: View.Input<Msg>
  readonly time?: View.Input<Msg>
  readonly tone?: AgendaTone
}
export interface AgendaDay<Msg = never> {
  readonly date: string
  readonly events?: readonly AgendaEvent<Msg>[]
  readonly label?: View.Input<Msg>
}
type Part = 'root' | 'title' | 'day' | 'event'
export type AgendaClassNames = Partial<Record<Part, string>>
export type AgendaStyles = Partial<Record<Part, Html.Style>>
export interface AgendaTexts {
  readonly allDay?: string
  readonly empty?: string
}
export interface AgendaProps<Msg = never> {
  readonly days: readonly AgendaDay<Msg>[]
  readonly title?: View.Input<Msg>
  readonly locale?: string
  readonly texts?: AgendaTexts
  readonly className?: string
  readonly classNames?: AgendaClassNames
  readonly style?: Html.Style
  readonly styles?: AgendaStyles
}

// Lucide 1.94 MapPin (ISC).
const pin: IconNode = [
  [
    'path',
    {
      d: 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0',
    },
  ],
  ['circle', { cx: 12, cy: 10, r: 3 }],
]

// The public type has six tones; 6.31 also normalizes color names at runtime.
const aliases = new Map<string, AgendaTone>([
  ['blue', 'info'],
  ['geekblue', 'info'],
  ['processing', 'info'],
  ['green', 'positive'],
  ['success', 'positive'],
  ['danger', 'negative'],
  ['error', 'negative'],
  ['red', 'negative'],
  ['volcano', 'negative'],
  ['gold', 'warning'],
  ['orange', 'warning'],
  ['yellow', 'warning'],
])

export function Agenda<Msg>(h: Html.H<Msg>, options: AgendaProps<Msg>) {
  const { days, title, locale = 'en-US', texts, styles, classNames } = options
  const month = new Intl.DateTimeFormat(locale, { month: 'short' })
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' })
  const event = ({ title, time, speaker, description, location, tone = 'accent' }: AgendaEvent<Msg>) => {
    const color = Object.hasOwn(c.bars, tone) ? tone : (aliases.get(tone) ?? 'accent')
    return h.div
      .class('lobe-agenda__event', c.event, classNames?.event)
      .style(styles?.event ?? {})
      .attr('data-tone', color)
      .children(
        h.span.class('lobe-agenda__bar', c.bars[color]).attr('aria-hidden', 'true'),
        h.span.class('lobe-agenda__time', c.time).children(time ?? texts?.allDay ?? 'All day'),
        h.div
          .class('lobe-agenda__body', c.body)
          .children(
            h.span.class('lobe-agenda__event-title', c.eventTitle).children(title),
            speaker && h.span.class('lobe-agenda__speaker', c.speaker).children(speaker),
            description && h.span.class('lobe-agenda__description', c.description).children(description),
            location &&
              h.span
                .class('lobe-agenda__location', c.location)
                .children(
                  Icon(h, { icon: pin, size: 12 }).style({ flexShrink: '0' }),
                  h.span.class(c.truncate).children(location),
                ),
          ),
      )
  }
  const day = ({ date, label, events = [] }: AgendaDay<Msg>) => {
    const local = new Date(/^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00` : date)
    const valid = !Number.isNaN(local.getTime())
    return h.div
      .class('lobe-agenda__day', c.day, classNames?.day)
      .style(styles?.day ?? {})
      .children(
        h.div
          .class('lobe-agenda__date', c.date)
          .children(
            h.span
              .class('lobe-agenda__weekday', c.weekday)
              .children(label ?? (valid ? weekday.format(local) : null)),
            h.span
              .class('lobe-agenda__day-number', c.dayNumber)
              .children(valid ? String(local.getDate()) : date),
            valid && h.span.class('lobe-agenda__month', c.month).children(month.format(local)),
          ),
        h.div
          .class('lobe-agenda__events', c.events)
          .children(
            events.length
              ? events.map(event)
              : h.span.class('lobe-agenda__empty', c.empty).children(texts?.empty ?? 'Nothing scheduled'),
          ),
      )
  }
  return h.div
    .class('lobe-agenda', c.root, options.className, classNames?.root)
    .style({ ...options.style, ...styles?.root })
    .children(
      title &&
        h.div.class('lobe-agenda__header', c.header).children(
          h.h3
            .class('lobe-agenda__title', c.title, classNames?.title)
            .style(styles?.title ?? {})
            .children(title),
        ),
      h.div.class('lobe-agenda__days', c.days).children(days.map(day)),
    )
}
