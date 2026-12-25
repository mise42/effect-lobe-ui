# 聊天输入与头部

对应 `@lobehub/ui/chat` 的 `ChatInputArea`、`ChatInputAreaInner`、`ChatInputActionBar`、`ChatSendButton`、`ChatHeader`、`ChatHeaderTitle` 和 `BackBottom`，均为 `(h, options)` 视图函数。

## 输入与发送

输入值归父组件：传 `value` 和 `onInput`。Enter 发送、Shift+Enter 换行，`mobile: true` 时两者互换。输入法组合中的 Enter 和 `loading` 期间的 Enter 都不发送，由 Effect 的 `keydown.composing` 判断，不依赖 `compositionstart` 记录。

`ChatInputArea` 默认 `expand: true`，铺满最近的定位祖先；`expand: false` 时放进底部可拖动的 `DraggablePanel`，用 `heights` 设初始、最小和最大高度，`onSizeChange` 报告拖动后的高度。上游发送后会调用 `setExpand(false)`；这里一次按键只发一条消息，有 `onSend` 时请在同一个处理分支里收起，未传 `onSend` 时发送 `onExpandChange(false)`。`ChatSendButton` 在 `loading` 时换成带旋转图标的 Stop。

## 头部和回到底部

`ChatHeader` 是 52px 的绝对定位栏，放在有定位的容器里。`BackBottom` 用 `target` 传滚动容器的 `id`，滚动到离底部超过 `visibilityHeight`（默认 240）时出现，点击平滑滚到底部，再发出可选的 `onClick`。隐藏时移出 Tab 顺序。

## 与 Lobe 6.31 的差异

- 文本框填满输入区并从顶部开始。上游把两行高的 textarea 在区域内垂直居中，可点击区域只有两行。
- `ChatInputAreaInner` 是原生 textarea，不提供 TextArea 的计数和自动高度；暗色下与上游一样带填充底色。
- `BackBottom` 的 `target` 是元素 `id` 而非 React ref。
- 没有响应式断点，`ChatInputActionBar` 的紧凑间距用 `mobile` 显式开启。
