import { styles } from '@lobehub/ui/es/AutoComplete/style'
import { autoCompleteClasses as part } from '@lobehub/ui/es/AutoComplete/stable'
import { inputClassNames, rootVariants } from '@lobehub/ui/es/Input/style'

const root = Object.fromEntries(
  ['outlined', 'filled', 'borderless'].map((variant) => [
    variant,
    Object.fromEntries(
      ['small', 'middle', 'large'].map((size) => {
        const classes = (shadow) => `lobe-input ${part()} ${rootVariants({ variant, size, shadow })}`
        return [size, { plain: classes(false), shadow: classes(true) }]
      }),
    ),
  ]),
)

export default {
  root,
  input: `${part('input')} ${inputClassNames.input}`,
  prefix: `${part('prefix')} ${inputClassNames.slot}`,
  suffix: `${part('suffix')} ${inputClassNames.slot}`,
  ...Object.fromEntries(Object.entries(styles).map(([key, value]) => [key, `${part(key)} ${value}`])),
}
