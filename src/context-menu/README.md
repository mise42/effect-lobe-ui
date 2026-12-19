# ContextMenu

一个 `ContextMenuHost` 可以在 `view` 内绘制多个 `ContextMenuTrigger`。每个触发区使用唯一的 DOM `id`。把 `onOpen` 报告的 ID 存入父组件模型并传回 `triggerId`，在 `onClose` 时置为 `null`。按 ID 生成 `items` 即可让不同触发区共用一个菜单。更新 `items` 不需要关闭或重新定位。

每个可操作项使用跨分组唯一的字符串 `key`。`onPick(key, checked)` 报告操作，普通项默认关闭，复选框和开关默认保持展开，用 `closeOnClick` 覆盖。父组件负责回写 `checked`。禁用项可以通过方向键聚焦，但不会触发操作。禁用触发区保留浏览器的右键菜单。

与 6.31.0 的差异：打开、更新和关闭由 Effect 消息和受控属性表达，不注册全局 store 或拦截器。支持一层分组、分隔线、文本标签、描述、附加文本、图标、危险项及头尾插槽，不包含子菜单和虚拟列表。开关使用单个 `menuitemcheckbox` 焦点，避免嵌套可交互控件。

[原生示例](demo/native.ts) · [上游对照](demo/reference.tsx)
