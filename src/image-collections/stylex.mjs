import { props } from '@stylexjs/stylex'
import { styles as gallery } from '@lobehub/ui/es/ImageGallery/style'
import { styles as select } from '@lobehub/ui/es/ImageSelect/styles'
import { styles as image } from '@lobehub/ui/es/Image/style'
import { stylish } from '@lobehub/ui/es/styles/stylex/stylish'

const cls = (...styles) => props(...styles).className
export default {
  root: cls(gallery.root),
  figure: cls(gallery.figure),
  feature: cls(gallery.figure, gallery.feature),
  item: cls(gallery.item, gallery.square),
  lead: cls(gallery.item, gallery.featureItem),
  caption: cls(gallery.caption),
  overlay: cls(gallery.overlayCaption),
  filled: cls(image.filled),
  outlined: cls(stylish.variantOutlinedWithoutHover),
  borderless: cls(stylish.variantBorderlessWithoutHover),
  option: cls(select.container),
  active: cls(select.container, select.active),
  img: cls(select.img),
  imgActive: cls(select.img, select.imgActive),
}
