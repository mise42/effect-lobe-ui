# Agent 步骤

`Thinking` 和 `ToolCall` 移植自 LobeChat 应用（lobehub/lobe-chat）的思考折叠框（`features/Conversation/components/Thinking`）和工具调用行（`Messages/AssistantGroup/Tool`）。Lobe UI 6.31 没有这两个组件，覆盖清单把它们单独列出，不计入 Lobe UI 的分子分母。两者都是 `(h, options)` 视图函数，基于本库已移植的 Accordion、Block、Spin、Text 和 Markdown。

## 状态归父组件

和 Accordion 的 `value` 一样，`open` 由父组件持有，点击标题发出 `onOpenChange(open)`。`ToolCall` 的 `debug`（`onDebugChange`）和 `showCustomRender`（`onCustomRenderChange`）同样受控；传了回调才显示对应的悬停按钮，传了 `onDelete` 才显示删除按钮。参数区的自动换行开关是纯视图状态，留在元素上，不进 Model。

## Thinking

- `thinking` 为真时标题显示旋转图标和闪光的 “Deep thinking...”；结束后显示原子图标（展开时变紫）和 “Deeply thought (in N seconds)”，`duration` 以毫秒计，没有时只显示 “Deeply thought”。
- `content` 是字符串时按流式 Markdown 渲染，每次传入累计全文并保持 `key` 稳定，`animated` 让新增文字淡入；也可以传任意视图。
- 正文区最高 `min(40vh, 320px)`，思考中自动滚到底；读者向上翻超过 120px 时停止跟随，翻回底部后恢复。
- `showLatestLine` 在思考中把最新一句写完的话放在标题旁：还在流式输出的段落只取已经结束的句子，避免显示半句。
- `loading` 且没有内容时显示骨架；`error` 配合 `onRetry` 且没有内容时显示加载失败和 Retry。

## ToolCall

- `status` 取 `streaming`（模型还在写参数）、`running`、`success`、`warning`、`error`、`pending`（等待用户批准）、`rejected`、`skipped`、`aborted`，对应 LobeChat 的状态图标；执行中用 Spin 的 `network` 动画并显示计时（`startTime`，默认从首次绘制算起）。
- `arguments` 传模型写出的原始 JSON 字符串。流式输出时可以是截断的文本，组件会补全未闭合的字符串和括号，并丢掉最后一个不完整的成员，先显示已有的值。
- 标题是 `title`（默认 `name`）加关键词。关键词默认按 LobeChat 的顺序从参数里取：描述类（`name`、`title`、`description` 等）、命令的第一行、查询、文件名、URL 的主机名、`summary`；`keyword: false` 隐藏。
- 默认详情和 LobeChat 一样：带边框的块，上面是参数表（悬停显示复制，可切换自动换行），下面是 `result`，JSON 会缩进显示。`error` 显示在块上方。`children` 是工具自己的结果视图，替换默认详情，传 `onCustomRenderChange` 后可以和参数视图来回切换。
- `pending` 时详情总是展开，传 `onApprove`、`onReject` 会显示批准和拒绝按钮。`rejected`（可带 `rejectedReason`）、`skipped` 和 `aborted` 显示说明，不显示参数。
- `debug` 在详情上方用 Tabs 显示 Arguments、Response、Function call 和 Error。
- `alwaysExpand` 保持展开并隐藏指示箭头。`compact` 对应 LobeChat 的紧凑密度：状态框变小且无边框，标题无内边距、12px，关键词变成小标签。

## 与 LobeChat 的差异

- LobeChat 从 store 推导状态，这里由调用方直接传 `status`、`arguments` 和 `result`。
- 没有内置工具的专用渲染器和 inspector（如 Shell 命令的“读取 app.ts”式标题、MCP App、图片预览）；需要时用 `title`、`keyword` 和 `children` 自己提供。
- 审批按钮直接放在行内，LobeChat 放在输入框上方的审批栏。拒绝理由输入框、批量批准没有移植。
- 结果和调试面板用等宽 `pre` 显示，没有代码高亮；参数是无法解析的文本时原样显示，不转成 YAML。
- 中止说明用普通说明行，本库 Alert 没有 `secondary` 类型。
- 思考区用原生滚动，没有 ScrollArea 的渐隐边缘；骨架和重试按钮沿用本库 Skeleton 和 Button。
- 文案默认英文，用 `texts` 覆盖。
