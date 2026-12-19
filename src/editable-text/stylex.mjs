import { props } from '@stylexjs/stylex'
import { sizeStyles, styles } from '@lobehub/ui/es/EditableText/style'

const cls = (...list) => props(...list).className

// Resolve atomic class conflicts with the same StyleX runtime as upstream, at build time only.
export default {
  root: 'lobe-editable-text el-inline-edit ' + cls(styles.root),
  inputSmall: cls(styles.inputSmall),
  sizes: {
    small: cls(sizeStyles.small),
    middle: cls(sizeStyles.middle),
    large: cls(sizeStyles.large),
  },
}
