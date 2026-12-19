import { props } from '@stylexjs/stylex'
import { styles } from '@lobehub/ui/es/Hotkey/style'
import { stylish } from '@lobehub/ui/es/styles/stylex/stylish'
import {
  ArrowBigUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowRightToLine,
  ArrowUp,
  ChevronUp,
  Command,
  CornerDownLeft,
  Delete,
  Grid2X2,
  Mouse,
  Option,
  Space,
} from 'lucide-react'
import LeftClick from '@lobehub/ui/es/icons/lucideExtra/LeftClickIcon'
import RightClick from '@lobehub/ui/es/icons/lucideExtra/RightClickIcon'
import LeftDoubleClick from '@lobehub/ui/es/icons/lucideExtra/LeftDoubleClickIcon'
import RightDoubleClick from '@lobehub/ui/es/icons/lucideExtra/RightDoubleClickIcon'

// Keep only Lucide's SVG node data in the native bundle, including Lobe's custom mouse glyphs.
const node = (icon) => icon.render({}).props.icon.node
export default {
  filled: props(styles.root, stylish.variantFilledWithoutHover).className,
  outlined: props(styles.root, stylish.variantOutlinedWithoutHover).className,
  borderless: props(styles.root, stylish.variantBorderlessWithoutHover, styles.borderless).className,
  icons: {
    Command: node(Command),
    Control: node(ChevronUp),
    Option: node(Option),
    Shift: node(ArrowBigUp),
    Meta: node(Grid2X2),
    Enter: node(CornerDownLeft),
    Backspace: node(Delete),
    Tab: node(ArrowRightToLine),
    Space: node(Space),
    Up: node(ArrowUp),
    Down: node(ArrowDown),
    Left: node(ArrowLeft),
    Right: node(ArrowRight),
    'Left Click': node(LeftClick),
    'Right Click': node(RightClick),
    'Middle Click': node(Mouse),
    'Left Double Click': node(LeftDoubleClick),
    'Right Double Click': node(RightDoubleClick),
  },
}
