import { props } from '@stylexjs/stylex'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'
import { toggleGroupItemMarker } from '@lobehub/ui/es/ToggleGroup/marker.stylex'
import { styles as s } from '@lobehub/ui/es/ToggleGroup/style'

// Resolve the same ordered StyleX layers as Lobe 6.31 ToggleGroup/atoms at build time.
function variant(root, tone, middle = s.itemMiddle, small = s.itemSmall) {
  const item = (size) => 'lobe-toggle-group__item ' + props(s.item, focusRing.info, size, tone).className
  return {
    root: 'lobe-toggle-group ' + props(s.root, root).className,
    middle: item(middle),
    small: item(small),
  }
}

export default {
  outlined: variant(s.rootOutlined, [toggleGroupItemMarker, s.itemOutlined, s.itemTone]),
  borderless: variant(s.rootBorderless, s.itemTone),
  segmented: variant(
    s.rootSegmented,
    [s.itemSegmented, s.itemSegmentedTone],
    s.itemSegmentedMiddle,
    s.itemSegmentedSmall,
  ),
  icon: 'lobe-toggle-group__item-icon ' + props(s.itemIcon).className,
  label: 'toggle-group-item-label lobe-toggle-group__item-label ' + props(s.itemLabel).className,
}
