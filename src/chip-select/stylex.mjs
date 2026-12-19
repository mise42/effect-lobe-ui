import { props } from '@stylexjs/stylex'
import { chipSelectClasses as bem } from '@lobehub/ui/es/ChipSelect/stable'
import { styles as s } from '@lobehub/ui/es/ChipSelect/style'

export default {
  root: `${bem()} ${props(s.root).className}`,
  head: props(s.head).className,
  label: `${bem('label')} ${props(s.label).className}`,
  count: `${bem('count')} ${props(s.count).className}`,
  chips: `${bem('chips')} ${props(s.chips).className}`,
  chip: `${bem('chip')} ${props(s.chip).className}`,
  checked: `${bem('chip')} ${props(s.chip, s.chipOn).className}`,
  check: bem('check'),
}
