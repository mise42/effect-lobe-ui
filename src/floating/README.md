# FloatingPanel 与 FloatingSheet

两个组件都由父级管理 `open`。保持组件挂载，收到 `onClose` 消息后将 `open` 设为 `false`，这样退出动画和焦点恢复才能完成。`content`、`actions`、`footer` 与 `headerActions` 接受 Effect UI 子节点数组。见[原生示例](demo/main.ts)。

- `FloatingPanel` 使用 Kit Dialog。可传 `trigger` 与 `onOpen`，或由外部控件打开。默认无遮罩、非模态，按 Escape、点外部或关闭按钮请求关闭；`keyboard`、`maskClosable`、`closable` 分别控制这三条路径。`afterClose` 在退出完成后发出。若要跨关闭保留尺寸，用 `onResizeEnd` 更新父级的 `width` 和 `height`。
- `FloatingSheet` 需要高度确定的父容器，`overlay` 模式还需父容器定位。高度和吸附点在 (0, 1] 内按父容器高度比例计算，其余按像素计算。它不捕获焦点，不处理 Escape 和外部点击。`dismissible` 只控制下拖关闭，松手时立即请求关闭。可通过 `headerActions` 提供键盘可用的关闭按钮。关闭时若焦点仍在内部，尝试回到打开时聚焦的元素。

相较 Lobe UI 6.31，不提供非受控 `defaultOpen`、React 自定义容器、Motion 配置、分部样式对象或 Toast 自动避让。原生组件不依赖 React，只有对照页按需加载原版。
