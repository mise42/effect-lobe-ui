import { props } from '@stylexjs/stylex'
import { styles as s } from '@lobehub/ui/es/Carousel/style'

const cls = (...styles) => props(...styles).className
export default {
  root: cls(s.root),
  scrollRoot: cls(s.root, s.rootScroll),
  viewport: cls(s.viewport),
  scrollViewport: cls(s.viewportScroll),
  track: cls(s.track),
  adaptive: cls(s.track, s.trackAdaptive),
  scrollTrack: cls(s.track, s.trackScroll),
  slide: cls(s.slide),
  scrollSlide: cls(s.slide, s.slideScroll),
  prev: cls(s.arrow, s.arrowPrev),
  next: cls(s.arrow, s.arrowNext),
  hidden: cls(s.arrowHidden),
  dots: cls(s.dots),
  dot: cls(s.dot),
}
