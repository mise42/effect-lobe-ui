# SortableList

`SortableList(h, { items, renderItem, onChange })` 是受控列表。每项需要稳定、唯一的字符串或数字 `id`。`onChange` 接收移动后的新数组并返回父组件消息，只有父组件回写 `items` 才会改变顺序。原地放下和取消不发消息。

`renderItem(item, { Item, DragHandle })` 返回一个绑定当前 ID 的 `Item({ variant, children })`。把 `DragHandle({ label })` 放在需要拖动的位置。默认 `gap` 为 8，`variant` 支持 `borderless`（默认）、`filled` 和 `outlined`。`renderOverlay` 可用同样的参数自定义指针预览，默认复用 `renderItem`。见[专页示例](demo/main.ts)。

列表和 `Item` 复用 `Flexbox` 布局参数。列表默认纵向，行内默认横向、`align: 'center'`、`gap: 4`，拖动预览复用同一布局。排序仍沿纵轴计算。

与 Lobe UI 6.31.0 的区别：

- 使用 Effect Kit 的 SortableList，插槽替代 React 静态子组件和上下文，不透传 React ref、Flex 和 ActionIcon 的全部属性。
- 手柄移动 4px 后开始拖动，按行中点确定插入位置，列表外释放会取消。用插入线标记落点，不复刻 dnd-kit 的行让位和落下动画。
- 聚焦手柄后按空格或 Enter 拾取，↑/↓ 移动，Home/End 跳到两端，空格、Enter 或 Tab 放下，Escape 取消。键盘模式用落点和读屏提示，不额外渲染浮层。
