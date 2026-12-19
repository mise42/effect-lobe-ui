# Video 与 VideoEmbed

从 `effect-lobe-ui` 导入 `Video`、`VideoEmbed`，应用入口加载 `effect-lobe-ui/style.css`。在 `Html.component` 的 `view` 中调用 `Video(h, { src, ... })` 或 `VideoEmbed(h, { url, title })`。

`Video` 使用浏览器的媒体解码和全屏能力。`muted`、`defaultPlaybackRate` 和 `captions` 是初始值，换源保留用户选择。`onPlay`、`onPause`、`onEnded`、`onError` 返回宿主消息；`onTimeUpdate` 接收秒数，`onRateChange`、`onMutedChange`、`onMarkerClick` 分别接收倍速、静音状态和标记。`onRetry` 可异步准备资源，完成后重新加载当前视频。

将稳定的函数传给 `ref` 获取 `VideoPlayer`，卸载时收到 `null`。用 `getState()` 读取当前状态，`subscribe` 返回取消订阅函数。`overlay` 接收同一状态并返回 Effect UI 视图。标记的 `label`、`content` 使用文本。章节和倍速用原生选择框，预览使用独立静音视频。未提供 React Hooks、外部 store 注入或 `Video.*` 自定义子组件组合。

`VideoEmbed` 按 6.31 的规则只识别 HTTP(S) 链接。YouTube 和 Vimeo 使用隐私嵌入地址，视频文件交给 `Video`，其他地址显示 `texts.unsupported`。相对路径和 Blob URL 可直接交给 `Video`。浏览器仍受站点嵌入策略、媒体格式和自动播放限制。
