import { props } from '@stylexjs/stylex'
import { accordionStyles, styles as s } from '@lobehub/ui/es/Accordion/style'
import { accordionHeaderMarker, accordionTriggerMarker } from '@lobehub/ui/es/Accordion/marker.stylex'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'

const cls = (...styles) => props(...styles).className
const variants = {}
for (const variant of ['borderless', 'filled', 'outlined']) {
  const outlined = variant === 'outlined'
  const header = [
    accordionHeaderMarker,
    s.header,
    { borderless: s.headerBorderless, filled: s.headerFilled }[variant],
  ]
  const content = [s.content, outlined ? s.contentOutlined : s.contentBorderless]
  const action = [s.action, variant === 'borderless' ? s.actionBorderless : s.actionOutlined]
  variants[variant] = {
    root: cls(s.root, outlined && s.rootOutlined),
    item: cls(s.item, outlined && s.itemOutlined),
    header: cls(...header),
    headerInline: cls(...header, !outlined && s.headerInline),
    trigger: cls(
      accordionTriggerMarker,
      focusRing.info,
      s.trigger,
      {
        borderless: s.triggerBorderless,
        filled: s.triggerFilled,
        outlined: s.triggerOutlined,
      }[variant],
    ),
    content: cls(...content),
    contentInline: cls(...content, variant === 'borderless' && s.contentInline),
    contentIndent: cls(...content, outlined ? s.contentIndentOutlined : s.contentIndent),
    action: cls(...action),
    actionVisible: cls(...action, s.actionAlwaysVisible),
  }
}
export default {
  variants,
  panel: accordionStyles.panel,
  indicator: {
    start: cls(s.indicator, s.indicatorStart),
    end: cls(s.indicator, s.indicatorEnd),
    inline: cls(s.indicator, s.indicatorInline),
  },
}
