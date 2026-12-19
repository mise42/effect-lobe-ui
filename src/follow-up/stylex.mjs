import { props } from '@stylexjs/stylex'
import { styles as s } from '@lobehub/ui/es/FollowUp/style'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'

export default {
  root: props(s.root).className,
  title: props(s.title).className,
  items: props(s.items).className,
  item: props(focusRing.info, s.item).className,
}
