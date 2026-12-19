import { props } from '@stylexjs/stylex'
import { styles } from '@lobehub/ui/es/Upload/style'

export default {
  trigger: props(styles.trigger).className,
  dragger: props(styles.dragger).className,
  over: props(styles.dragger, styles.draggerOver).className,
  icon: props(styles.draggerIcon).className,
  title: props(styles.draggerTitle).className,
  description: props(styles.draggerDescription).className,
}
