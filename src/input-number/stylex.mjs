import { props } from '@stylexjs/stylex'
import { inputRootStyles, styles } from '@lobehub/ui/es/Input/style'

// Resolve Lobe 6.31 InputNumber StyleX classes at build time only.
const cls = (...list) => props(...list).className

const variants = ['outlined', 'filled', 'borderless']
const sizes = ['small', 'middle', 'large']

const root = Object.fromEntries(
  variants.map((variant) => [
    variant,
    Object.fromEntries(
      sizes.map((size) => [
        size,
        {
          plain: 'lobe-input-number ' + cls(inputRootStyles({ variant, size, shadow: false })),
          shadow: 'lobe-input-number ' + cls(inputRootStyles({ variant, size, shadow: true })),
        },
      ]),
    ),
  ]),
)

export default {
  root,
  input: 'lobe-input-number__input ' + cls(styles.input, styles.numberInput),
  prefix: 'lobe-input-number__prefix ' + cls(styles.slot),
  suffix: 'lobe-input-number__suffix ' + cls(styles.slot),
  controls: {
    small: 'lobe-input-number__controls ' + cls(styles.numberControls, styles.numberControlsSmall),
    middle: 'lobe-input-number__controls ' + cls(styles.numberControls),
    large: 'lobe-input-number__controls ' + cls(styles.numberControls),
  },
  increment: {
    small: 'lobe-input-number__increment ' + cls(styles.numberControl, styles.numberControlSmall),
    middle: 'lobe-input-number__increment ' + cls(styles.numberControl),
    large: 'lobe-input-number__increment ' + cls(styles.numberControl, styles.numberControlLarge),
  },
  decrement: {
    small: 'lobe-input-number__decrement ' + cls(styles.numberControl, styles.numberControlSmall),
    middle: 'lobe-input-number__decrement ' + cls(styles.numberControl),
    large: 'lobe-input-number__decrement ' + cls(styles.numberControl, styles.numberControlLarge),
  },
}
