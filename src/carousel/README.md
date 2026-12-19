# Carousel

```ts
Carousel(h, {
  ariaLabel: 'Gallery',
  arrows: true,
  children: [h.div.children('Dawn'), h.div.children('Noon'), h.div.children('Dusk')],
  onIndexChange: (index) => Message.Selected({ index }),
})
```

`children` 数组的每一项占一页。`index` 从 0 开始，省略时由组件维护，`defaultIndex` 只设置初始值。`slide` 默认循环，触摸或笔水平滑动至少 40px 切换。Tab 聚焦按钮，Enter 或空格激活，和 6.31.0 一样不拦截方向键。`autoplay: true` 每 5 秒切换，也可以传毫秒数。

`layout: 'scroll'` 使用原生横向滚动。停稳 120ms 后报告最靠近起点的页；末尾可能同时显示多页。此布局忽略轮播点、循环、自动播放和自适应高度。

Effect 侧用 `ref` 回调接收 `goTo`、`next` 和 `prev`，卸载时收到 `null`。`arrowRender` 用已绑定的 `button` 替代 React `onClick`，例如 `({ button, className, direction }) => button.class(className).children(direction)`。返回 `undefined` 保留默认箭头。根节点提供 `ariaLabel`、`className` 和 `style`，不透传 React DOM 属性或 skin。
