import { props } from '@stylexjs/stylex'
import { styles as input } from '@lobehub/ui/es/Input/style'
import { styles as searchBar } from '@lobehub/ui/es/SearchBar/style'

// Resolve atomic class conflicts with the same StyleX runtime as upstream, at build time only.
const cls = (...list) => props(...list).className

export default {
  search: 'lobe-search-bar el-search ' + cls(searchBar.search),
  tag: 'lobe-search-bar__short-key ' + cls(searchBar.tag),
  clear: 'lobe-input__clear ' + cls(input.clear),
  clearIcon: cls(input.clearIcon),
}
