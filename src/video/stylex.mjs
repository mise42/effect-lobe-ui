import { props } from '@stylexjs/stylex'
import { styles as s } from '@lobehub/ui/es/Video/style'

const cls = (...styles) => props(...styles).className
export default {
  ...Object.fromEntries(Object.entries(s).map(([name, style]) => [name, cls(style)])),
  raised: cls(s.caption, s.captionRaised),
  hovered: cls(s.segment, s.segmentHovered),
  active: cls(s.barButton, s.barButtonActive),
}
