import { props } from '@stylexjs/stylex'
import { styles } from '@lobehub/ui/es/dashboard/Surface/style'
import { surfaceMarker } from '@lobehub/ui/es/dashboard/Surface/marker.stylex'

const part = (name, ...rules) => `lobe-dashboard-surface__${name} ${props(...rules).className}`
export default {
  root: props(styles.card, styles.content, styles.clip).className,
  linked: props(styles.cardLinked, surfaceMarker).className,
  header: part('header', styles.header),
  heading: part('heading', styles.heading),
  title: part('title', styles.title),
  desc: part('desc', styles.desc),
  headingLink: part('heading-link', styles.headingLink),
  arrowLink: part('arrow-link', styles.arrowLink),
  arrow: part('arrow', styles.arrow),
  arrowInLink: part('arrow', styles.arrow, styles.arrowInLink),
  extra: part('extra', styles.extra),
  body: part('body', styles.body),
  chart: part('chart', styles.chart),
  loading: part('loading', styles.loading),
}
