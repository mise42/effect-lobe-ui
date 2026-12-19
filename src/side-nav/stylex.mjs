import { props } from '@stylexjs/stylex'
import { styles as rail } from '@lobehub/ui/es/SideNav/style'
import { styles as s } from '@lobehub/ui/es/DraggableSideNav/style'

const css = (...styles) => props(...styles).className
const edge = (side) => ({
  toggle: css(s.toggleRoot, s[`toggle${side}`]),
  handle: css(s.handle, s[`handle${side}`]),
  resize: css(s.resizeHandle, s[`resizeHandle${side}`]),
  highlight: css(s.resizeHandle, s.resizeHandleHighlight, s[`resizeHandle${side}`]),
})
export default {
  rail: css(rail.root),
  container: css(s.container),
  content: css(s.contentContainer),
  borderless: css(s.contentContainer, s.contentContainerNoBorder),
  header: css(s.header),
  body: css(s.body),
  footer: css(s.footer),
  icon: css(s.handlerIcon),
  left: edge('Left'),
  right: edge('Right'),
}
