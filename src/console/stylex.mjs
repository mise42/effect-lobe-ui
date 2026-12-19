import { props } from '@stylexjs/stylex'
import { styles as a } from '@lobehub/ui/es/dashboard/AuthLayout/style'
import { styles as s } from '@lobehub/ui/es/dashboard/ConsoleShell/style'
import { consoleBrandMarker } from '@lobehub/ui/es/dashboard/ConsoleShell/marker.stylex'
import { styles as n } from '@lobehub/ui/es/dashboard/ConsoleNav/style'

const cls = (...args) => props(...args).className
const parts = (styles, names) => Object.fromEntries(names.split(' ').map((name) => [name, cls(styles[name])]))
export default {
  auth: {
    ...parts(a, 'page header tools main aside logo titleNode footer backdrop'),
    grid: cls(a.page, a.grid),
    card: [false, true].map((split) =>
      [false, true].map((lift) => cls(a.lift, split && a.liftSplit, lift && a.elevated)),
    ),
    frame: [cls(a.frame), cls(a.frame, a.split)],
    form: [cls(a.form), cls(a.form, a.formSplit)],
  },
  shell: {
    ...parts(
      s,
      'shell skipLink sidebar brandMark brandAnchor brandLockup brandName brandClose navSlot sidebarBottom topbar topbarDivider topbarMain tools main',
    ),
    workspace: cls(s.workspace, s.workspaceLight),
    brand: cls(s.brand, consoleBrandMarker),
    rail: cls(s.sidebar, s.sidebarCollapsed),
  },
  nav: {
    ...parts(n, 'nav topItems badge dot navIcon groupItems groupPanel chevron skeletonGroup skeletonFooter'),
    top: cls(n.topItems, n.topItemsDivided),
    label: cls(n.itemLabel, n.railFade),
    small: cls(n.itemLabel, n.groupLabelNested),
    folded: cls(n.groupPanel, n.groupPanelCollapsed),
    arrow: cls(n.chevron, n.chevronFolded),
    railDot: cls(n.dot, n.dotRail),
    group: [cls(n.group), cls(n.group, n.groupLevelIcon), cls(n.group, n.groupNested)],
    rows: [false, true].map((active) =>
      [0, 1, 2].map((i) => ({
        item: cls(n.item, active && n.itemActive, i && n.itemIndented, n['itemIndent' + i]),
        header: [false, true].map((nested) =>
          [false, true].map((icon) =>
            cls(
              n.groupHeader,
              active && n.groupHeaderActive,
              icon && n.groupHeaderIcon,
              !nested && icon && n.groupHeaderRailIcon,
              nested && n.groupHeaderNested,
              nested && active && n.groupHeaderNestedActive,
              n['groupHeaderIndent' + i],
            ),
          ),
        ),
      })),
    ),
    placeholder: cls(n.item, n.skeletonRow),
    heading: cls(n.groupHeader, n.skeletonRow),
    sub: cls(n.item, n.itemIndented, n.itemIndent1, n.skeletonRow),
  },
}
