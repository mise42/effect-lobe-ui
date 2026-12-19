import { props } from '@stylexjs/stylex'
import { menuSharedClassNames as shared, menuStyles as s } from '@lobehub/ui/es/DropdownMenu/style'

export default {
  ...shared,
  danger: props(s.item, s.danger).className,
  slots: props(s.popup, s.popupWithSlots).className + ' lobe-menu-popup',
}
