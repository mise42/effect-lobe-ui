import { props } from '@stylexjs/stylex'
import { styles as button } from '@lobehub/ui/es/Button/style'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'
import { styles as back } from '@lobehub/ui/es/chat/BackBottom/style'
import { styles as header, titleStyles as title } from '@lobehub/ui/es/chat/ChatHeader/style'
import { actionBarStyles as bar, sendButtonStyles as send, styles as area } from '@lobehub/ui/es/chat/ChatInputArea/style'

const c = (...styles) => props(...styles).className

export default {
  area: { container: c(area.container), fullscreen: c(area.fullscreen), textarea: c(area.textareaContainer) },
  bar: { root: c(bar.root), left: c(bar.left) },
  hint: c(send.hint),
  header: { root: c(header.container), left: c(header.left), center: c(header.center), right: c(header.right) },
  title: {
    container: c(title.container),
    row: c(title.titleContainer),
    title: c(title.title),
    titleWithDesc: c(title.titleWithDesc),
    desc: c(title.desc),
  },
  // Lobe's BackBottom: a small round secondary Button with the chat's own placement.
  back: 'lobe-button ' + c(button.base, focusRing.info, button.sizeSmall, button.variantFill, button.shapeRound, back.root),
}
