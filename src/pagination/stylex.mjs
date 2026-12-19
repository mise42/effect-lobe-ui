import { props } from '@stylexjs/stylex'
import { menuClassNames, menuStyles } from '@lobehub/ui/es/DropdownMenu/style'
import { inputClassNames, inputRootStyles } from '@lobehub/ui/es/Input/style'
import { paginationJumpMarker } from '@lobehub/ui/es/Pagination/marker.stylex'
import { styles as pagination } from '@lobehub/ui/es/Pagination/style'
import { styles as select, triggerStyles } from '@lobehub/ui/es/Select/style'

// Resolve atomic StyleX classes with the same runtime as @lobehub/ui at build time only.
const cls = (...list) => props(...list).className

export default {
  root: 'el-pagination lobe-pagination ' + cls(pagination.root),
  align: {
    start: cls(pagination.aligned, pagination.start),
    center: cls(pagination.aligned, pagination.center),
    end: cls(pagination.aligned, pagination.end),
  },
  total: 'lobe-pagination__total ' + cls(pagination.total),
  prev: {
    middle: 'lobe-pagination__prev ' + cls(pagination.button),
    small: 'lobe-pagination__prev ' + cls(pagination.button, pagination.small),
  },
  next: {
    middle: 'lobe-pagination__next ' + cls(pagination.button),
    small: 'lobe-pagination__next ' + cls(pagination.button, pagination.small),
  },
  item: {
    middle: 'lobe-pagination__item ' + cls(pagination.button),
    small: 'lobe-pagination__item ' + cls(pagination.button, pagination.small),
  },
  jump: {
    middle: 'lobe-pagination__jump ' + cls(paginationJumpMarker, pagination.ellipsis),
    small: 'lobe-pagination__jump ' + cls(paginationJumpMarker, pagination.ellipsis, pagination.smallEllipsis),
  },
  ellipsisDots: cls(pagination.ellipsisDots),
  ellipsisIcon: cls(pagination.ellipsisIcon),
  simplePager: 'lobe-pagination__simple-pager ' + cls(pagination.simplePager),
  simpleSlash: cls(pagination.simpleSlash),
  jumper: 'lobe-pagination__jumper ' + cls(pagination.jumper),
  go: {
    middle: 'lobe-pagination__go ' + cls(pagination.button),
    small: 'lobe-pagination__go ' + cls(pagination.button, pagination.small),
  },
  inputRoot: {
    middle:
      'lobe-input lobe-pagination__jumper-input ' +
      cls(inputRootStyles({ size: 'middle', variant: 'outlined' }), pagination.jumperInput),
    small:
      'lobe-input lobe-pagination__jumper-input ' +
      cls(inputRootStyles({ size: 'small', variant: 'outlined' }), pagination.jumperInput),
  },
  inputControl: 'lobe-input__input ' + inputClassNames.input,
  sizeTrigger: {
    middle:
      'lobe-select lobe-pagination__size-changer ' +
      cls(triggerStyles({ size: 'middle', variant: 'outlined' }), pagination.sizeChanger),
    small:
      'lobe-select lobe-pagination__size-changer ' +
      cls(triggerStyles({ size: 'small', variant: 'outlined' }), pagination.sizeChanger),
  },
  selectValue: 'lobe-select__value ' + cls(select.value),
  selectValueText: cls(select.valueText),
  selectIcon: 'lobe-select__icon ' + cls(select.icon),
  selectPositioner:
    'lobe-pagination-select-positioner ' + menuClassNames.positioner + ' ' + cls(select.positioner),
  selectPopup:
    'lobe-pagination-select-popup ' +
    menuClassNames.popup +
    ' ' +
    cls(menuStyles.popup, select.popup, select.popupBounds),
  selectList: 'lobe-pagination-select-list ' + cls(select.list),
  selectItem: 'lobe-pagination-select-item ' + cls(menuStyles.item, select.itemBoldSelected),
  selectIndicator: 'lobe-pagination-select-indicator ' + cls(select.itemIndicator),
}
