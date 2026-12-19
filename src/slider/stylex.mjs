import { props } from '@stylexjs/stylex'
import { sliderStyles, styles } from '@lobehub/ui/es/Slider/style'
import { sliderMarker } from '@lobehub/ui/es/Slider/marker.stylex'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'

export default {
  ...sliderStyles,
  root: props(sliderMarker, styles.root).className,
  thumb: props(styles.thumb, focusRing.info).className,
}
