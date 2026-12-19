import { props } from '@stylexjs/stylex'
import { styles } from '@lobehub/ui/es/ScrollArea/style'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'

export default {
  root: props(styles.root).className,
  viewport: props(styles.viewport, focusRing.info).className,
  scrollbar: props(styles.scrollbar).className,
  thumb: props(styles.thumb).className,
  corner: props(styles.corner).className,
}
