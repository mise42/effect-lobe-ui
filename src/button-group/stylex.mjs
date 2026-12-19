import { props } from '@stylexjs/stylex'
import { styles } from '@lobehub/ui/es/ButtonGroup/style'
import { styles as actions } from '@lobehub/ui/es/ActionIconGroup/style'
import { stylish } from '@lobehub/ui/es/styles/stylex/stylish'

const cls = (...styles) => props(...styles).className
export default {
  field: cls(styles.field),
  head: cls(styles.head),
  label: cls(styles.label),
  group: cls(styles.group),
  item: cls(styles.item),
  checked: cls(styles.item, styles.itemOn),
  filled: cls(actions.root, stylish.variantFilledWithoutHover),
  outlined: cls(actions.root, stylish.variantOutlinedWithoutHover),
  borderless: cls(actions.root, actions.borderless),
  glass: cls(actions.glass),
  shadow: cls(actions.shadow),
  disabled: cls(actions.disabled),
}
