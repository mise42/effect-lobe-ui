import { props } from '@stylexjs/stylex'
import { styles } from '@lobehub/ui/es/Button/style'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'
import { inputClassNames, rootVariants, styles as input } from '@lobehub/ui/es/Input/style'
import { styles as segmented } from '@lobehub/ui/es/Segmented/style'
import { segmentedMarker } from '@lobehub/ui/es/Segmented/marker.stylex'

// Resolve atomic class conflicts with the same StyleX runtime as upstream, at build time only.
const button = (...extra) => 'lobe-button ' + props(styles.base, focusRing.info, ...extra).className
const cls = (...list) => props(...list).className
// Lobe 6.31 renders the legacy `type="text"` as its ghost variant.
const appearances = {
  default: [styles.variantDefault, [styles.variantDefault, styles.dangerOutlined]],
  primary: [styles.variantPrimary, styles.dangerSolid],
  text: [styles.ghostDefault, styles.ghostDanger],
  link: [styles.variantLink, [styles.variantLink, styles.dangerInline]],
}
const looks = (size, square) => {
  const result = {}
  for (const [name, [plain, danger]] of Object.entries(appearances)) {
    for (const [suffix, look] of [
      ['', plain],
      [' danger', danger],
    ]) {
      result[name + suffix] = button(size, look)
      result[name + suffix + ' icon-only'] = button(size, look, square)
    }
  }
  return result
}
const buttonLooks = {
  small: looks(styles.sizeSmall, styles.iconOnlySmall),
  middle: looks(styles.sizeMiddle, styles.iconOnlyMiddle),
  large: looks(styles.sizeLarge, styles.iconOnlyLarge),
}
export default {
  buttonVariants: {
    default: buttonLooks.middle.default,
    primary: buttonLooks.middle.primary,
  },
  buttonLooks,
  buttonParts: {
    block: cls(styles.block),
    iconEnd: cls(styles.iconEnd),
    icon: 'lobe-button__icon ' + cls(styles.iconBox, styles.iconStack),
    glyph: cls(styles.iconBox, styles.iconGlyph),
    glyphHidden: cls(styles.iconBox, styles.iconGlyph, styles.iconGlyphHide),
    spinnerSlot: 'lobe-button__spinner ' + cls(styles.iconBox, styles.spinnerSlot),
    spinnerSlotShown:
      'lobe-button__spinner ' + cls(styles.iconBox, styles.spinnerSlot, styles.spinnerSlotShow),
    spinnerStacked: 'lobe-button__spinner ' + cls(styles.iconBox, styles.spinnerStacked),
    visual: cls(styles.spinnerVisual),
    visualShown: cls(styles.spinnerVisual, styles.spinnerVisualShow),
    spinner: cls(styles.spinner),
  },
  inputRoot: Object.fromEntries(
    ['outlined', 'filled'].map((variant) => [
      variant,
      {
        small: 'lobe-input ' + rootVariants({ variant, size: 'small' }),
        middle: 'lobe-input ' + rootVariants({ variant }),
        large: 'lobe-input ' + rootVariants({ variant, size: 'large' }),
      },
    ]),
  ),
  inputControl: 'lobe-input__input ' + inputClassNames.input,
  inputPrefix: 'lobe-input__prefix ' + inputClassNames.slot,
  inputSuffix: 'lobe-input__suffix ' + inputClassNames.slot,
  clear: 'lobe-input__clear ' + cls(input.clear),
  clearIcon: cls(input.clearIcon),
  passwordToggle: 'lobe-input-password__toggle ' + cls(input.passwordToggle),
  segmented: 'lobe-segmented ' + cls(segmentedMarker, segmented.list, segmented.listFilled),
  segmentedBlock:
    'lobe-segmented ' + cls(segmentedMarker, segmented.list, segmented.listBlock, segmented.listFilled),
  segmentedItem: 'lobe-segmented__item ' + cls(segmented.item, focusRing.info, segmented.itemMiddle),
  segmentedItemBlock:
    'lobe-segmented__item ' + cls(segmented.item, focusRing.info, segmented.itemBlock, segmented.itemMiddle),
  segmentedLabel: 'lobe-segmented__item-label ' + cls(segmented.itemLabel),
}
