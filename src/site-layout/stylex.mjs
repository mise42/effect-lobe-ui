import { props } from '@stylexjs/stylex'
import { styles as grid } from '@lobehub/ui/es/Grid/style'
import { styles as header } from '@lobehub/ui/es/Header/style'
import { styles as burger } from '@lobehub/ui/es/Burger/style'
import { styles as drawer } from '@lobehub/ui/es/Drawer/style'
import { styles as list } from '@lobehub/ui/es/List/style'
import { listItemMarker } from '@lobehub/ui/es/List/marker.stylex'
import { styles as button } from '@lobehub/ui/es/Button/style'
import { styles as icon } from '@lobehub/ui/es/ActionIcon/style'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'

const cls = (...styles) => props(...styles).className
const toggles = {}
for (const [variant, look] of Object.entries({
  borderless: button.ghostDefault,
  filled: button.variantFill,
  outlined: button.variantDefault,
})) {
  for (const size of ['Small', 'Middle', 'Large']) {
    toggles[variant + size.toLowerCase()] = cls(
      button.base,
      focusRing.info,
      button['size' + size],
      look,
      button['iconOnly' + size],
      icon.root,
      icon['size' + size],
    )
  }
}

// ListRow resolves the Burger overrides last, including for disabled links.
const rows = {}
for (const full of [false, true])
  for (const state of ['idle', 'active', 'current'])
    for (const danger of [false, true])
      for (const disabled of [false, true]) {
        const name = `${full}-${state}-${danger}-${disabled}`
        rows[name] = cls(
          focusRing.info,
          list.row,
          state !== 'idle' && list.active,
          danger && list.danger,
          disabled && list.disabled,
          full ? burger.largeRow : burger.row,
          state === 'current' && (full ? burger.largeRowCurrent : burger.rowCurrent),
        )
      }

export default {
  grid: cls(grid.root),
  header: cls(header.root),
  logo: cls(header.left, header.fixed),
  nav: cls(header.nav),
  actions: cls(header.right),
  toggles,
  rows,
  fullHeader: cls(burger.fullHeader),
  floating: cls(drawer.extra, drawer.extraFloating),
  close: cls(drawer.close, focusRing.info),
  footer: cls(burger.footer),
  list: cls(list.root),
  item: cls(list.item, listItemMarker),
  divider: cls(list.divider),
  marker: cls(list.marker),
  body: cls(list.body),
  label: cls(list.label),
  description: cls(list.description),
  children: cls(list.children),
  extra: cls(list.extra),
  itemActions: cls(list.actions),
  showActions: cls(list.actions, list.showAction),
}
