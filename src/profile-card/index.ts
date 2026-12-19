// Lobe UI 6.31 ProfileCard (MIT, see LICENSE.lobe-ui).
import { Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Icon, type IconNode } from '../actions/index'
import { Tag } from '../feedback/index'
import { classes as c } from '../../lib/styles/profile-card'

export interface ProfileStat {
  readonly label: string
  readonly value: string | number
}
type Part = 'root' | 'banner' | 'body' | 'contacts' | 'stats'
export interface ProfileCardProps<Msg> {
  /** Distinguishes portrait state when one parent renders several cards. */
  readonly key?: string
  readonly name: string
  readonly avatar?: string
  readonly location?: string
  readonly role?: string
  readonly company?: string
  readonly texts?: { readonly at?: string }
  readonly bio?: string
  readonly tags?: readonly string[]
  readonly tagRender?: (tag: string) => View.Input<Msg>
  readonly stats?: readonly ProfileStat[]
  /** Contact address for the mailto link. */
  readonly emailAddress?: string
  readonly phone?: string
  readonly website?: string
  readonly className?: string
  readonly style?: Html.Style
  readonly classNames?: Partial<Record<Part, string>>
  readonly styles?: Partial<Record<Part, Html.Style>>
}

// Lucide 1.94, ISC: MapPin, Building2, Mail, Phone and Globe.
const icons: Record<string, IconNode> = {
  location: [
    [
      'path',
      {
        d: 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0',
      },
    ],
    ['circle', { cx: 12, cy: 10, r: 3 }],
  ],
  company: [
    [
      'path',
      {
        d: 'M10 12h4M10 8h4M14 21v-3a2 2 0 0 0-4 0v3M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16',
      },
    ],
  ],
  mail: [
    ['path', { d: 'm22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7' }],
    ['rect', { x: 2, y: 4, width: 20, height: 16, rx: 2 }],
  ],
  phone: [
    [
      'path',
      {
        d: 'M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384',
      },
    ],
  ],
  website: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', { d: 'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20' }],
  ],
}
const message = UiSchema.TaggedEnum({ Failed: { src: Schema.String } })
const Portrait = Html.component({
  name: 'ProfileCard.Portrait',
  props: Schema.Struct({ name: Schema.String, src: Schema.optional(Schema.String) }),
  model: Schema.Struct({ failed: Schema.String }),
  message,
}).make({
  init: () => ({ failed: '' }),
  update: { Failed: ($, { src }) => $.evolve({ failed: src }) },
  view: (h, { failed }) => {
    const { name, src } = h.props
    const words = name.trim().split(/\s+/)
    const initials = ((words[0][0] ?? '') + (words.length > 1 ? words.at(-1)![0] : '')).toUpperCase()
    return h.span
      .class('lobe-profile-card__avatar', c.avatar)
      .children(
        initials || '?',
        src &&
          src !== failed &&
          h.img
            .key(src)
            .class(c.img)
            .attrs({ alt: name, src, loading: 'lazy' })
            .on('error', message.Failed({ src })),
      )
  },
})

export function ProfileCard<Msg>(h: Html.H<Msg>, options: ProfileCardProps<Msg>) {
  const {
    name,
    avatar,
    location,
    role,
    company,
    texts,
    bio,
    tagRender,
    emailAddress,
    phone,
    website,
    classNames,
    styles,
  } = options
  const tags = options.tags?.filter((tag) => typeof tag === 'string' && tag) ?? []
  const stats = options.stats?.filter((stat) => stat?.label).slice(0, 4) ?? []
  const contacts = []
  if (emailAddress) contacts.push({ icon: icons.mail, href: `mailto:${emailAddress}`, value: emailAddress })
  if (phone)
    contacts.push({ icon: icons.phone, href: `tel:${phone.replaceAll(/[^+\d]/g, '')}`, value: phone })
  if (website)
    contacts.push({
      icon: icons.website,
      href: /^https?:/.test(website) ? website : `https://${website}`,
      value: website.replace(/^https?:\/\//, ''),
    })
  const part = (key: Part) =>
    h.div
      .class(
        key === 'root' ? 'lobe-profile-card' : `lobe-profile-card__${key}`,
        c[key],
        key === 'root' && options.className,
        classNames?.[key],
      )
      .style({
        ...(key === 'root'
          ? options.style
          : key === 'stats'
            ? { gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }
            : undefined),
        ...styles?.[key],
      })
  const truncate = (value: string) => h.span.class(c.truncate).children(value)
  return part('root').children(
    part('banner'),
    part('body').children(
      h.div
        .class(c.head)
        .children(
          Portrait(h, { key: options.key, props: { name, src: avatar } }),
          location &&
            h.span
              .class('lobe-profile-card__location', c.location)
              .children(
                Icon(h, { icon: icons.location, size: 12, className: c.inlineIcon }),
                truncate(location),
              ),
        ),
      h.div
        .class(c.nameBlock)
        .children(
          h.span.class('lobe-profile-card__name', c.name).children(name),
          (role || company) &&
            h.span
              .class('lobe-profile-card__role', c.role)
              .children(
                role && truncate(role),
                role && company && h.span.class(c.at).children(texts?.at ?? 'at'),
                company &&
                  h.span
                    .class('lobe-profile-card__company', c.company)
                    .children(
                      Icon(h, { icon: icons.company, size: 12, className: c.inlineIcon }),
                      truncate(company),
                    ),
              ),
        ),
      bio && h.p.class('lobe-profile-card__bio', c.bio).children(bio),
      tags.length > 0 &&
        h.div
          .class('lobe-profile-card__tags', c.tags)
          .children(
            ...tags.map((tag) =>
              tagRender ? tagRender(tag) : Tag(h, { label: tag }).class('lobe-profile-card__tag'),
            ),
          ),
      stats.length > 0 &&
        part('stats').children(
          stats.map(({ label, value }) =>
            h.div
              .class('lobe-profile-card__stat', c.stat)
              .children(h.span.class(c.value).children(String(value)), h.span.class(c.label).children(label)),
          ),
        ),
      contacts.length > 0 &&
        part('contacts').children(
          contacts.map(({ icon, href, value }) =>
            h.a
              .class('lobe-profile-card__contact', c.contact)
              .attrs({ href, rel: 'noreferrer', target: href.startsWith('http') ? '_blank' : undefined })
              .children(h.span.class(c.contactIcon).children(Icon(h, { icon, size: 14 })), truncate(value)),
          ),
        ),
    ),
  )
}
