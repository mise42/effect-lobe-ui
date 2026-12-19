import { props } from '@stylexjs/stylex'
import { styles as s } from '@lobehub/ui/es/Citation/style'
import { styles as icon } from '@lobehub/ui/es/Favicon/style'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'

export default {
  root: props(s.root).className,
  marker: props(focusRing.info, s.marker).className,
  card: props(s.card).className,
  source: props(s.source).className,
  title: props(s.title).className,
  snippet: props(s.snippet).className,
  link: props(s.link).className,
  favicon: props(icon.root, icon.square).className,
  image: props(icon.image).className,
}
