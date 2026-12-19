# EmojiPicker

对应 Lobe UI 6.31 的表情页。`value` 和 `open` 分别控制头像和浮层；不传时从 `defaultAvatar`（🤖）和 `defaultOpen` 初始化。父组件接收 `Changed({ value })`、`OpenChanged({ open })` 和 `Deleted()`。删除会恢复默认头像。`customEmojis` 选中后返回第一张图片的 `src`。

打开后焦点在搜索框。输入英文名称、关键词、短码或表情，左右移动一格，上下移动一行，Enter 选中，Escape 关闭。中英文界面共用英文搜索词。最近九项只保存在当前组件实例中，分类按钮切换列表。

表情来自锁定版上游使用的 `@emoji-mart/data` 1.2.1 `sets/15/native.json`。`index.ts` 末尾按原分类顺序保留默认字形、名称、短码和搜索词（含别名），空行分组，首次打开时解析。MIT 声明随 JS 发布。原生侧使用系统表情字体，不加载 Emoji Mart 运行时或 Fluent CDN。

不含肤色变体、模型头像、上传裁剪、自定义标签页、React 渲染回调和完整的 Avatar / Popover 属性透传。搜索排序和分类滚动与 Emoji Mart 有差异。
