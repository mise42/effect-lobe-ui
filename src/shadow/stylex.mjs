import { props } from '@stylexjs/stylex'
import { styles as mask } from '@lobehub/ui/es/MaskShadow/style'
import { styles as scroll } from '@lobehub/ui/es/ScrollShadow/style'

const cls = (...styles) => props(...styles).className
export default {
  mask: Object.fromEntries(
    ['top', 'bottom', 'left', 'right'].map((side) => [side, cls(mask.root, mask[side])]),
  ),
  vertical: cls(scroll.root, scroll.vertical),
  horizontal: cls(scroll.root, scroll.horizontal),
  hidden: cls(scroll.hideScrollBar),
  edge: {
    top: cls(scroll.top),
    bottom: cls(scroll.bottom),
    'top-bottom': cls(scroll.topBottom),
    left: cls(scroll.left),
    right: cls(scroll.right),
    'left-right': cls(scroll.leftRight),
  },
}
