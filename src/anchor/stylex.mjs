import { props } from '@stylexjs/stylex'
import { styles } from '@lobehub/ui/es/Anchor/style'
import { anchorClasses } from '@lobehub/ui/es/Anchor/stable'

const part = (name, ...styles) => `${anchorClasses(name)} ${props(...styles).className}`
export default {
  root: part(undefined, styles.root),
  marker: part('marker', styles.marker),
  list: part('list', styles.list),
  nestedList: part('list', styles.list, styles.listNested),
  link: part('link', styles.link),
  nestedLink: part('link', styles.link, styles.linkNested),
}
