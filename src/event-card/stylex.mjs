import { props } from '@stylexjs/stylex'
import { styles as s, dotStyles } from '@lobehub/ui/es/EventCard/style'

export default {
  ...Object.fromEntries(Object.entries(s).map(([key, style]) => [key, props(style).className])),
  covered: props(s.body, s.bodyWithCover).className,
  plain: props(s.body, s.bodyNoCover).className,
  inset: props(s.main, s.mainWithCover).className,
  gradients: Object.values(dotStyles).map((fill) => props(s.dot, fill).className),
}
