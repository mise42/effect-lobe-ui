# Tree

从 `effect-lobe-ui` 导入 `Tree` 和 `TreeDataNode`，加载 `effect-lobe-ui/style.css`。调用 `Tree(h, { props, onEmit })`，`props.treeData` 中的 `key` 在整棵树内唯一，`title` 为字符串。

`expandedKeys`、`selectedKeys`、`checkedKeys` 分别控制展开、选择和勾选。受控时由父组件把 `Expanded`、`Selected`、`Checked` 事件的 `keys` 写回对应属性。事件还包含 `node` 与 `expanded`、`selected` 或 `checked`。不传受控值时可用 `defaultExpandAll` 或相应的 `default…Keys` 初始化。

与 Lobe 6.31 一致，禁用节点仍可聚焦和展开，禁止选择和勾选。`selectable: false` 只限制选择。方向键在可见行间移动，Home / End 到首尾，`*` 展开同级分支，`vimKeys` 开启 j / k。Enter 选择，空格优先勾选。`multiple` 下 Ctrl / ⌘ 点击切换，Shift 连选跳过不可选项。`checkStrictly` 关闭父子勾选联动。

原生版按可见行渲染，保留层级和箭头旋转，不做子面板高度动画。使用 Effect 局部焦点引用，不接 React FocusScope。提供默认图标、引导线和根级 `className` / `style`，未适配自定义渲染、分槽样式或右键回调。
