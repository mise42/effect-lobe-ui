import { props } from '@stylexjs/stylex'
import { styles as s } from '@lobehub/ui/es/ComparisonTable/style'
import { styles as tag, colorStyles } from '@lobehub/ui/es/Tag/style'
import { colorsPreset } from '@lobehub/ui/es/Tag/utils'
import { stylish } from '@lobehub/ui/es/styles/stylex/stylish'

const cls = (...styles) => props(...styles).className
export default {
  root: cls(s.root),
  header: cls(s.header),
  title: cls(s.title),
  scroll: cls(s.scroll),
  fadeLeft: cls(s.fadeLeft),
  fadeRight: cls(s.fadeRight),
  fadeBoth: cls(s.fadeBoth),
  table: cls(s.table),
  ruled: cls(s.table, s.tableRuled),
  headRow: cls(s.headRow),
  featureHead: cls(s.featureHead),
  option: cls(s.optionHead),
  highlightedOption: cls(s.optionHead, s.highlightHead),
  optionInner: cls(s.optionInner),
  optionName: cls(s.optionName),
  row: cls(s.row),
  feature: cls(s.feature),
  cell: cls(s.cell),
  highlightedCell: cls(s.cell, s.highlight),
  check: cls(s.check),
  cross: cls(s.cross),
  empty: cls(s.empty),
  value: cls(s.value),
  badge: props(
    tag.root,
    stylish.variantFilledWithoutHover,
    tag.small,
    colorStyles.fill(colorsPreset('purple', 'fillTertiary')),
    colorStyles.stroke(colorsPreset('purple', 'fillQuaternary')),
    colorStyles.text(colorsPreset('purple', 'active')),
  ),
  badgeText: cls(tag.text),
}
