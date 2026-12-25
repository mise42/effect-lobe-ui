# 聊天消息

对应 `@lobehub/ui/chat` 的 `ChatItem`、`ChatList`、`ChatActionsBar`、`EditableMessage`、`EditableMessageList`、`MessageInput`、`MessageModal` 和 `TokenTag`。均为 `(h, options)` 视图函数，消息内容用 Markdown 源码传入，在宿主加载 `effect-lobe-ui/style.css`。

## 状态归父组件

`ChatItem` 和 `EditableMessage` 的 `editing`、`ChatList` 的 `editingId`、`MessageModal` 的 `open` 都由父组件持有。确认编辑依次发出 `onChange(value)` 和 `onEditingChange(false)` 两条消息，取消或 Esc 只发后者。草稿由内部的 `MessageInput` 保存，`Mod+Enter` 确认、`Escape` 取消，进入编辑时焦点移入编辑器。`EditableMessageList` 和 `ChatActionsBar` 的下拉菜单自持状态，前者每次修改报告完整列表。

`ChatList` 把用户消息放在右侧气泡，支持 `loadingId`、历史分隔线（`enableHistoryCount`、`historyCount`），以及按角色、`default` 兜底的 `renderMessages`、`renderMessagesExtra`、`renderErrorMessages`、`renderActions` 和 `renderItems`。默认操作栏的 Edit 和 Alt+双击发出 `onEditingChange(id, true)`，Copy 写入剪贴板并在列表自带的 `ToastHost` 中提示，所有操作再经 `onActionsClick` 上报。单独使用 `ChatActionsBar` 不需要 Toast。

## 流式回复

流式时每次传入累计全文，并给 `ChatItem` 稳定的 `key`（列表用消息 `id`）。`markdownProps: { animated: true }` 让新增文字淡入，`loading` 在头像上显示旋转标记并设置 `aria-busy`。停止生成用 `ChatSendButton`（见 `src/chat-input/`）。

## 工具调用与思考过程

Lobe UI 6.31 没有这类组件，本库从 LobeChat 应用移植了 `Thinking` 和 `ToolCall`（见 `src/agent/`）。演示页的 Agent 回合把 `Thinking` 放进 `aboveMessage`、`ToolCall` 放进 `messageExtra`，再流式输出回答；`belowMessage` 可放 `FollowUp`。实现见 `demo/native.ts`。

## 与 Lobe 6.31 的差异

- 上游 `ChatList` 不传 `renderMessages` 和 `renderActions` 时不显示正文和操作栏，这里默认显示。按角色查找渲染器时先取角色、再取 `default`。
- 头像不加载 Fluent Emoji 图片，emoji 按文字显示。代码块沿用本库 Markdown 的限制，没有高亮和复制按钮。
- `MessageInput` 的取消按钮使用默认款（本库 Button 没有 `secondary`），快捷键提示用原生 `title`，额外绑定了 Esc 取消。`MessageModal` 没有全屏切换。
- `error` 只接收 Alert 的 `title`、`description` 和 `type`，`errorMessage` 显示在 “Show Details” 展开区。
- `EditableMessageList` 的内容框不自动聚焦，角色选择使用本库 `Select`。
- 悬停才显示的时间和操作栏在键盘聚焦时也会显示。
- 没有响应式断点，移动端布局用 `mobile: true` 显式开启。
