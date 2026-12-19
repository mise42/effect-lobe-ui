import { props } from '@stylexjs/stylex'
import { rootStyles, styles } from '@lobehub/ui/es/Markdown/style'

export default {
  root: `el-markdown lobe-markdown lobe-typography ${styles.gfm} ${props(rootStyles.root).className}`,
  chat: styles.chat,
}
