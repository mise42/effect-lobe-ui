import { props } from '@stylexjs/stylex'
import { styles } from '@lobehub/ui/es/SortableList/style'
import { stylish } from '@lobehub/ui/es/styles/stylex/stylish'

export default {
  list: props(styles.container).className,
  borderless: props(styles.item, stylish.variantBorderlessWithoutHover).className,
  filled: props(styles.item, stylish.variantFilledWithoutHover, styles.itemVariant).className,
  outlined: props(styles.item, stylish.variantOutlinedWithoutHover, styles.itemVariant).className,
}
