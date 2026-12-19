# SearchBar

对照 `@lobehub/ui@6.31.0` 的 `SearchBar` 原生实现，复用 `src/controls` 的 `Input` 与 `src/actions` 的 `Icon`。

## 用法

```ts
import { SearchBar } from 'effect-lobe-ui'

SearchBar(h, {
  props: {
    enableShortKey: true,
    shortKey: 'mod+k',
    placeholder: '搜索组件或文档...',
  },
  onEmit: {
    InputChanged: ({ value }) => Message.Changed({ value }),
    Searched: ({ value }) => Message.Searched({ value }),
    Cleared: () => Message.Cleared(),
  },
})
```

同级渲染多个 `SearchBar` 时应提供稳定且互不相同的 `key`。

## Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` | — | 受控值；省略时由组件内部维护非受控状态 |
| `defaultValue` | `string` | `''` | 非受控模式初始值 |
| `placeholder` | `string` | `'Type keywords...'` | 占位文本；未提供 `label` 和 `id` 时同时作为无障碍名称 |
| `label` | `string` | — | 无障碍名称（`aria-label`） |
| `id` | `string` | — | 绑定到内部 `<input>`，配合外部 `<label for>` 使用 |
| `size` | `'small' \| 'middle' \| 'large'` | `'middle'` | 尺寸 |
| `variant` | `'outlined' \| 'filled' \| 'borderless'` | 浅色 `outlined` / 暗色 `filled` | 外观变体 |
| `maxLength` | `number` | — | 最大字符数 |
| `loading` | `boolean` | `false` | 为 `true` 时前缀图标切换为旋转加载图标并设置 `data-loading` |
| `allowClear` | `boolean` | `true` | 有内容时在悬停或聚焦态显示清空按钮 |
| `clearLabel` | `string` | `'Clear'` | 清空按钮的 `aria-label` |
| `enableShortKey` | `boolean` | `false` | 启用快捷键聚焦与空态未聚焦时的快捷键徽标 |
| `shortKey` | `string` | `'mod+k'` | 快捷键组合（不含 `+` 时自动补全 `mod+` 前缀） |

## Events

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `InputChanged` | `{ value: string }` | 输入内容变化或点击清空按钮时触发 |
| `Searched` | `{ value: string }` | 输入框内按 Enter 提交时触发；中文输入法组合态（`composing`）期间按 Enter 不会触发 |
| `Cleared` | `{}` | 点击清空按钮时触发，且保持或将焦点移回 `<input>` |

## 已知边界

- 未适配上游装饰性 `spotlight` 发光效果。
- 复用共享 `Input` 原语，暂未适配 `disabled`、`readOnly`、`shadow` 与自定义 `styles` / `classNames`。
