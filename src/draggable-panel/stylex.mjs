import { props } from '@stylexjs/stylex'
import { styles } from '@lobehub/ui/es/DraggablePanel/style'
import { draggablePanelMarker, draggablePanelToggleMarker } from '@lobehub/ui/es/DraggablePanel/marker.stylex'

export default {
  ...Object.fromEntries(Object.entries(styles).map(([name, style]) => [name, props(style).className])),
  root: props(styles.root, draggablePanelMarker).className,
  toggleButton: props(styles.toggleButton, draggablePanelToggleMarker).className,
  horizontalButton: props(styles.toggleButton, styles.toggleButtonHorizontal, draggablePanelToggleMarker)
    .className,
}
