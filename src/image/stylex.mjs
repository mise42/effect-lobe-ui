import { props } from '@stylexjs/stylex'
import { styles } from '@lobehub/ui/es/Image/style'
import { stylish } from '@lobehub/ui/es/styles/stylex/stylish'

export default {
  filled: props(styles.root, styles.filled).className,
  outlined: props(styles.root, stylish.variantOutlinedWithoutHover).className,
  borderless: props(styles.root, stylish.variantBorderlessWithoutHover).className,
}
