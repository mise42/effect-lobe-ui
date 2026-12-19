import { props } from '@stylexjs/stylex'
import { chatLoadingDotsClasses as name } from '@lobehub/ui/es/chat/LoadingDots/stable'
import { delays, styles } from '@lobehub/ui/es/chat/LoadingDots/style'

const dots = (style, ...offsets) =>
  offsets.map((delay) => `${name('dot')} ${props(style, delay).className}`)

export default {
  container: `lobe-loading-dots ${name()} ${props(styles.container).className}`,
  orbitWrapper: `lobe-loading-dots ${name()} ${props(styles.orbitWrapper).className}`,
  orbitContainer: `${name('orbit')} ${props(styles.orbitContainer).className}`,
  variants: {
    dots: dots([styles.dot, styles.defaultDot], delays.d0, delays.d15, delays.d30),
    typing: dots([styles.dot, styles.typingDot], delays.d0, delays.d15, delays.d30),
    wave: dots([styles.dot, styles.waveDot], delays.d0, delays.d12, delays.d24),
    pulse: dots([styles.dot, styles.pulseDot], delays.d0),
    orbit: dots(styles.orbitDot, delays.d0, delays.dMinus40, delays.dMinus80),
  },
}
