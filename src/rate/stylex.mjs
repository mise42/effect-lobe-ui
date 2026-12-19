import { props } from '@stylexjs/stylex'
import { styles as s } from '@lobehub/ui/es/Rate/style'

const cls = (...styles) => props(...styles).className
export default {
  field: 'lobe-rate ' + cls(s.field),
  root: cls(s.root),
  star: 'lobe-rate__star ' + cls(s.star),
  interactive: 'lobe-rate__star ' + cls(s.star, s.starInteractive),
  empty: 'lobe-rate__empty ' + cls(s.icon, s.empty),
  fill: 'lobe-rate__fill ' + cls(s.fill),
  icon: cls(s.icon),
  half: cls(s.half),
  full: cls(s.half, s.halfFull),
  label: 'lobe-rate__label ' + cls(s.label),
  row: 'lobe-rate__row ' + cls(s.row),
  value: 'lobe-rate__value ' + cls(s.value),
  count: 'lobe-rate__count ' + cls(s.count),
}
