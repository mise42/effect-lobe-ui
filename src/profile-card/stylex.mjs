import { props } from '@stylexjs/stylex'
import { styles as s } from '@lobehub/ui/es/ProfileCard/style'

const cls = (...list) => props(...list).className
export default {
  root: cls(s.card, s.root),
  banner: cls(s.banner),
  body: cls(s.body),
  head: cls(s.head),
  avatar: cls(s.avatar),
  img: cls(s.img, s.avatarImg),
  location: cls(s.location),
  inlineIcon: cls(s.inlineIcon),
  truncate: cls(s.truncate),
  nameBlock: cls(s.nameBlock),
  name: cls(s.name),
  role: cls(s.role),
  at: cls(s.at),
  company: cls(s.company),
  bio: cls(s.bio),
  tags: cls(s.tags),
  stats: cls(s.stats),
  stat: cls(s.stat),
  value: cls(s.statValue),
  label: cls(s.statLabel),
  contacts: cls(s.contacts),
  contact: cls(s.contact),
  contactIcon: cls(s.contactIcon),
}
