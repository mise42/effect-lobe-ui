// Lobe UI 6.31 (MIT, see LICENSE.lobe-ui). Resolve overlapping atoms before shipping.
import { props } from '@stylexjs/stylex'
import { styles as s, markerStyles } from '@lobehub/ui/es/List/style'
import { listItemMarker } from '@lobehub/ui/es/List/marker.stylex'
import { styles as g } from '@lobehub/ui/es/GlideHighlight/style'
import { focusRing } from '@lobehub/ui/es/styles/stylex/focusRing'

const cls = (...styles) => props(...styles).className
const map = (keys, make) => Object.fromEntries(keys.map((key) => [key, make(key)]))
const toggle = (style, make) => ({ off: make(false), on: make(style) })
const root = map(['borderless', 'filled', 'outlined'], (variant) =>
  map(['none', 'horizontal', 'bullet', 'number'], (mode) =>
    cls(
      s.root,
      s[variant],
      markerStyles[mode] && [s.native, markerStyles[mode]],
      mode === 'horizontal' && s.horizontal,
    ),
  ),
)
const item = map(['plain', 'button', 'glide'], (mode) =>
  toggle(s.compactRow, (compact) =>
    toggle(s.active, (active) =>
      toggle(s.danger, (danger) =>
        toggle(s.disabled, (disabled) =>
          cls(
            mode !== 'plain' && focusRing.info,
            s.row,
            compact,
            mode === 'glide' && s.rowGlide,
            active,
            danger,
            disabled,
            mode === 'plain' && s.staticRow,
          ),
        ),
      ),
    ),
  ),
)
export default {
  root,
  item,
  ...map(
    [
      'actions',
      'body',
      'children',
      'connector',
      'description',
      'divider',
      'extra',
      'glideRoot',
      'head',
      'label',
      'marker',
    ],
    (key) => cls(s[key]),
  ),
  headLabel: cls(s.label, s.headLabel),
  showAction: cls(s.actions, s.showAction),
  row: cls(s.item, listItemMarker),
  customMarker: cls(s.item, listItemMarker, s.hideMarker),
  container: cls(g.root),
  highlight: cls(g.highlight),
  visible: cls(g.highlight, g.visible),
  moving: cls(g.highlight, g.gliding, g.visible),
  fading: cls(g.highlight, g.gliding),
}
