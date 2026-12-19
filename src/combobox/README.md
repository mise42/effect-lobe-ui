# Combobox

基于 `effect/ui/kit` 的 `Combobox`（`inputInPopup: true`）移植 `@lobehub/ui@6.31.0` `Combobox`。

## 能力与约束

- `value` 始终由父组件受控管理；未传入或传入已不在 `options` 中的值时显示占位文本。
- `open` 可选受控；不传时由组件内部 `Model` 维护并在每次打开时清空搜索词，传入时通过 `onOpenChange` 请求父组件切换。
- 搜索基于 Kit 的 `makeComboboxFilter` 匹配 `label`、`value` 与 `keywords`（大小写、重音与标点不敏感）；IME 组合输入期间不提前过滤，也不响应 `Enter`/`Arrow`/`Escape`，直到 `compositionend` 提交后再过滤并高亮首项。
- 同级存在多个实例时传不同且稳定的 `key`。
- 相比上游暂不提供非受控 `defaultValue`/`defaultOpen`、`ref`、React 节点 `label` 及自定义 `classNames`/`styles` 插槽。
