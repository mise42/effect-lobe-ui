import { props } from '@stylexjs/stylex'
import {
  dividerStyles as d,
  fieldStyles as f,
  groupStyles as g,
  titleStyles as t,
} from '@lobehub/ui/es/Form/style'
import { formGroupTriggerMarker } from '@lobehub/ui/es/Form/marker.stylex'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'
import { stylish } from '@lobehub/ui/es/styles/stylex/stylish'

const cls = (...styles) => props(...styles).className
const outline = stylish.variantOutlinedWithoutHover
export default {
  divider: cls(d.root),
  hidden: cls(d.root, d.hidden),
  content: cls(t.content),
  title: cls(t.title),
  desc: cls(t.desc),
  horizontal: cls(f.root, f.horizontal),
  vertical: cls(f.root, f.vertical),
  label: cls(f.label),
  control: cls(f.control),
  verticalControl: cls(f.control, f.controlVertical),
  error: cls(f.error),
  outlined: cls(outline, g.rootOutlined),
  filled: cls(g.rootFilled),
  body: cls(g.body),
  boxed: cls(g.body, g.bodyBoxed),
  filledBody: cls(g.body, g.bodyBoxed, outline, g.bodyFilled, g.bodyFilledLight),
  header: cls(g.header, g.headerBoxed),
  borderlessHeader: cls(g.header, g.headerBorderless),
  groupTitle: cls(g.title),
  borderlessTitle: cls(g.title, g.titleBorderless),
  groupDesc: cls(g.desc),
  mobileTitle: cls(g.title, g.mobileTitle),
  mobileHeader: cls(g.header, g.mobileHeader),
  mobileBody: cls(g.mobileBody),
  trigger: cls(formGroupTriggerMarker, focusRing.info, g.trigger),
  chevron: cls(g.chevron),
  panel: cls(g.panel),
}
