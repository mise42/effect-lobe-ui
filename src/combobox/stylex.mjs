import { props } from '@stylexjs/stylex'
import { comboboxClasses } from '@lobehub/ui/es/Combobox/stable'
import { styles } from '@lobehub/ui/es/Combobox/style'

// Resolve Lobe 6.31 Combobox StyleX classes at build time so no StyleX or Lobe JS ships at runtime.
const cls = (...list) => props(...list).className

export default {
  root: `${comboboxClasses()} ${cls(styles.root)}`,
  label: `${comboboxClasses('label')} ${cls(styles.label)}`,
  trigger: `${comboboxClasses('trigger')} ${cls(styles.trigger)}`,
  value: `${comboboxClasses('value')} ${cls(styles.truncate)}`,
  valuePlaceholder: `${comboboxClasses('value')} ${cls(styles.truncate, styles.placeholder)}`,
  chevron: `lobe-combobox__chevron ${cls(styles.chevron)}`,
  popup: `${comboboxClasses('popup')} ${cls(styles.popup)}`,
  command: cls(styles.command),
  searchWrap: cls(styles.searchWrap),
  search: `${comboboxClasses('search')} ${cls(styles.search)}`,
  searchIcon: cls(styles.searchIcon),
  searchInput: cls(styles.searchInput),
  list: `${comboboxClasses('list')} ${cls(styles.list)}`,
  group: cls(styles.group),
  empty: `${comboboxClasses('empty')} ${cls(styles.empty)}`,
  item: `${comboboxClasses('item')} ${cls(styles.item)}`,
  itemActive: `${comboboxClasses('item')} ${cls(styles.item, styles.itemActive)}`,
  itemDisabled: `${comboboxClasses('item')} ${cls(styles.item, styles.itemDisabled)}`,
  itemActiveDisabled: `${comboboxClasses('item')} ${cls(styles.item, styles.itemActive, styles.itemDisabled)}`,
  truncate: cls(styles.truncate),
  check: `${comboboxClasses('check')} ${cls(styles.check)}`,
  checkOn: `${comboboxClasses('check')} ${cls(styles.check, styles.checkOn)}`,
}
