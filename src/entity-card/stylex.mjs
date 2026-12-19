import { props } from '@stylexjs/stylex'
import { styles as s } from '@lobehub/ui/es/EntityCard/style'
import { styles as b } from '@lobehub/ui/es/Button/style'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'

const cls = (...list) => props(...list).className
const button = (variant) => cls(b.base, focusRing.info, b.sizeSmall, variant)
export default {
  vertical: cls(s.card, s.root),
  horizontal: cls(s.card, s.root, s.horizontal),
  verticalLink: cls(s.card, s.cardClickable, s.root, s.clickable),
  horizontalLink: cls(s.card, s.cardClickable, s.root, s.horizontal, s.clickable),
  image: cls(s.image),
  square: cls(s.image, s.imageHorizontal),
  slot: cls(s.imageSlot),
  squareSlot: cls(s.imageSlot, s.imageHorizontal),
  body: cls(s.body),
  head: cls(s.head),
  title: cls(s.title),
  subtitle: cls(s.subtitle),
  rating: cls(s.rating),
  stars: cls(s.stars),
  filled: cls(s.star, s.starFill),
  empty: cls(s.star, s.starEmpty),
  description: cls(s.clamp3, s.description),
  meta: cls(s.meta),
  actions: cls(s.actions),
  solid: button(b.variantPrimary),
  soft: button(b.variantFill),
  outline: button(b.variantDefault),
  ghost: button(b.ghostDefault),
}
