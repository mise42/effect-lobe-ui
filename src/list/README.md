# List、GlideHighlight 和 A

`List(h, { items, selectable: true, defaultActiveKey: 0 })` 在内部保存选中项。传入 `activeKey` 改为受控模式，`null` 表示没有选中项。字符串行按索引取键；会重排的行请提供稳定的字符串或数字键。

行和列表的 `onClick` 依次接收 `{ item, key }`，不传 React 合成事件。选中项变化时再调用 `onActiveChange`。回调返回宿主消息。内容槽使用 `View.Input`，图标使用 `IconNode`，行内样式使用 `Html.Style`。

`A(h).attr('href', '#start').children('Start')` 使用原生链接，不读取 React 路由配置。`GlideHighlight(h, { children })` 默认跟踪 `[data-glide-row]`，可用 `rowSelector` 指定其他行。它与 `List` 的 `glide` 共用 Effect Mount，不提供 React Hook。
