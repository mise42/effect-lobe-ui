import { props } from '@stylexjs/stylex'
import { styles as s } from '@lobehub/ui/es/Tree/style'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'

const cls = (...styles) => props(...styles).className
export default {
  root: cls(s.root),
  guide: cls(s.guide),
  guidePath: cls(s.guidePath),
  switcher: cls(s.switcher),
  leaf: cls(s.switcher, s.switcherLeaf),
  icon: cls(s.icon),
  checkbox: cls(s.checkbox),
  inline: cls(s.node, focusRing.info),
  inlineDisabled: cls(s.node, focusRing.info, s.nodeDisabled),
  block: cls(s.node, focusRing.info, s.nodeBlock, s.nodeHover),
  selected: cls(s.node, focusRing.info, s.nodeBlock, s.nodeSelected),
  disabled: cls(s.node, focusRing.info, s.nodeBlock, s.nodeDisabled),
  disabledSelected: cls(s.node, focusRing.info, s.nodeBlock, s.nodeDisabledSelected, s.nodeDisabled),
  titleBlock: cls(s.title, s.titleBlock),
  title: cls(s.title, s.titleInline),
  titleSelected: cls(s.title, s.titleInline, s.titleInlineSelected),
  titleDisabled: cls(s.title, s.titleInline, s.titleInlineDisabled),
}
