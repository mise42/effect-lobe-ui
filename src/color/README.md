# ColorSwatches 和 ColorPicker

从 `effect-lobe-ui` 导入组件，另加载 `effect-lobe-ui/style.css`。在 `Html.component` 的 `view` 里传 `props`、`onEmit`，同级多个实例使用不同的 `key`。见[原生示例](demo/native.ts)。

- `ColorSwatches` 的 `Picked({ value })` 对应 `onChange`。空色项用 `color: ''` 表示主题主色，选中时返回 `undefined`。`transparent` 是独立选项。自定义颜色只在确认时选中。
- `ColorPicker` 的 `Changed({ value })` 用于实时预览，`Completed({ value })` 用于确认。开启 `alpha` 后返回八位 HEX，否则返回六位。`value` 控制显示值，`defaultValue` 只用于初始值。`recent` 默认开启，同页各实例打开时读取最近九个去重的确认值。
- `custom: true` 配合 `slots.trigger` 替换按钮内容，按钮本身由 Kit 管理。`ColorSwatches` 开启 `enableColorPicker` 和 `customPicker` 时用 `slots.picker` 替换内置选色器，宿主自行绑定受控值和事件。

与 Lobe UI 6.31.0 的差异：使用原生格式下拉框、数字输入和文本 `title`，色块是可键盘操作的按钮。`style` 接受 CSS 声明字符串。未透传 React ref、任意 Flexbox 属性或渲染回调。HEX 可独立解析，其他 CSS 颜色依赖浏览器 Canvas；CSS 变量可作为色块显示，不能反解为通道。屏幕取色仅在浏览器提供 EyeDropper 时可用。
