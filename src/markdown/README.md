# Markdown

从 `effect-lobe-ui` 导入 `Markdown`，在宿主加载 `effect-lobe-ui/style.css`。在 Effect UI 的 `view` 中调用 `Markdown(h, { children: text, variant: 'chat' })`。`variant` 默认是 `default`。可设置 `fontSize`、`lineHeight`、`headerMultiple`、`marginMultiple` 和 `borderRadius`。

每次追加后传入**累计全文**。`Markdown(h, { children: text, animated: true })` 让新追加的普通文字按片段淡入 180 ms。同一父组件里的多个流需分别传入稳定的 `key`。首次挂载、替换、缩短、代码、`enableStream: false` 或系统开启减少动效时直接显示。快速追加时上一片段立即显示完整。Effect 的文本节点没有源码位置，按顺序匹配旧源码时，链接地址或代码中重复出现的文字可能被视为已显示。

`className` 和 `style` 作用于根元素。`views` 接受 Effect 4.2.1 的 `Partial<Markdown.Views<Msg, R>>`，逐项覆盖默认视图。自定义 `Text` 接管文字渲染和动画，自定义 `Link` 接管链接属性。

`MarkdownParser.parseMarkdownLenient` 每次重新解析，`Markdown.view` 渲染普通 `div`。未闭合链接先显示文本，代码围栏可以边收边显示。没有 Streamdown 的自动补全、逐字或逐词调速、增量解析或跨挂载缓存。大文档可由宿主合并多次更新。

支持标题、段落、强调、删除线、引用、分隔线、嵌套列表、只读任务列表、表格、链接、图片、行内代码和代码块。链接与图片遵循 Effect 的 URL 规则：允许相对地址、HTTP(S)、mailto 和 tel；不支持的协议保留为文本。HTTP(S) 链接在新标签打开并设置 `noopener noreferrer`。图片仍可能发起外部请求。

与 Lobe 6.31 的差异：不执行原始 HTML 或岛指令，不转换 `<br>`，也不提供 remark/rehype 插件、LaTeX、Mermaid、脚注与引用卡片、GitHub 提示块、视频和图库预览。代码块保留语言类与原文，不带高亮、复制工具栏或 HTML 预览；表格没有复制按钮。扩展语法按 Effect 的普通 Markdown 规则处理。
