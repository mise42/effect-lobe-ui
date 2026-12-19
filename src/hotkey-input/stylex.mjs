import { props } from '@stylexjs/stylex'
import { styles as s } from '@lobehub/ui/es/HotkeyInput/style'
import { Undo2, X } from 'lucide-react'

const cls = (...list) => props(...list).className
export default {
  wrapper: cls(s.wrapper),
  input: cls(s.hiddenInput),
  value: cls(s.value),
  placeholder: cls(s.placeholder),
  error: cls(s.errorText),
  shadow: cls(s.shadow),
  disabled: cls(s.disabled),
  control: Object.fromEntries(
    ['outlined', 'filled', 'borderless'].map((variant) => [
      variant,
      {
        idle: cls(s.root, s[variant]),
        focused: cls(s.root, s[variant], s.focused),
        error: cls(s.root, s[variant], s.error, variant === 'outlined' && s.errorOutlined),
      },
    ]),
  ),
  reset: Undo2.render({}).props.icon.node,
  clear: X.render({}).props.icon.node,
}
