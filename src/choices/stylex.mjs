import { menuSharedClassNames, menuStyles } from '@lobehub/ui/es/DropdownMenu/style'
import { props } from '@stylexjs/stylex'

export default {
  ...menuSharedClassNames,
  danger: props(menuStyles.item, menuStyles.danger).className,
}
