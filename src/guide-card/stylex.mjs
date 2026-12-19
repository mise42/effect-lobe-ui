import { props } from '@stylexjs/stylex'
import { styles as s } from '@lobehub/ui/es/GuideCard/style'
import { stylish } from '@lobehub/ui/es/styles/stylex/stylish'

const cls = (...list) => props(...list).className
export default {
  filled: cls(s.root, s.filledLight),
  outlined: cls(s.root, stylish.variantOutlinedWithoutHover),
  borderless: cls(s.root, stylish.variantBorderlessWithoutHover),
  shadow: cls(s.shadow),
  cover: cls(s.cover),
  content: cls(s.content),
  title: cls(s.title),
  desc: cls(s.desc),
}
