import { props } from '@stylexjs/stylex'
import { styles, toneFillStyles } from '@lobehub/ui/es/Agenda/style'

export default {
  ...Object.fromEntries(Object.entries(styles).map(([key, style]) => [key, props(style).className])),
  bars: Object.fromEntries(
    Object.entries(toneFillStyles).map(([tone, fill]) => [tone, props(styles.eventBar, fill).className]),
  ),
}
