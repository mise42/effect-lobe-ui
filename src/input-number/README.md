# InputNumber

基于 `effect/ui/kit` `NumberField` 移植的 `@lobehub/ui@6.31.0` `InputNumber`。

## 用法

- 受控值 `value: number | null`（`null` 表示空值），配合 `onChange`（每次合法输入、清空或步进触发）与可选 `onCommit`（失焦、键盘步进、滚轮或松开步进按钮时触发）。
- 同级多个实例需传入不同的 `key`，以隔离各自的输入缓冲状态。
- `precision` 会合并为 `Intl.NumberFormat` 的 `minimumFractionDigits` / `maximumFractionDigits`，并与 `format`、`locale` 一起传给 `Kit.NumberField`。
- `changeOnWheel` 映射到 `allowWheelScrub`；`controls` 默认 `true`；`variant` 默认浅色 `outlined`、暗色 `filled`。
- 与 `Kit.Field` 配合时，可将 `field.control(h.input)` 传入 `element`，以继承可访问名称与校验属性；独立使用时可用 `label` / `id` 和 `invalid`。

## 限制

- 不提供 `scrubArea` 拖拽调值包装和命令式 `ref`。
- 步进按钮遵循 `Kit.NumberField` 约定，到达 `min`/`max`、禁用或只读时使用 `data-disabled` 与 `aria-disabled="true"` 而非原生 `disabled` 属性。
- `classNames` 与内联 `styles` 覆盖暂未暴露。
