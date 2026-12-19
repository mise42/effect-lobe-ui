# EditableText 行内编辑文本

原生 Effect UI 移植自 `@lobehub/ui@6.31.0` 的 `EditableText`，复用本库 `Input`（`src/controls`）与 `ActionIcon`（`src/actions`）。

## 用法

```ts
import { EditableText } from 'effect-lobe-ui'

EditableText(h, {
  props: {
    value: model.title,
    size: 'small',
    variant: 'borderless',
    placeholder: '输入标题',
    label: '标题',
  },
  onEmit: {
    Changed: ({ value }) => Message.SavedTitle({ value }),
    ValueChanging: () => undefined,
    EditingChanged: ({ editing }) => Message.SetEditing({ editing }),
  },
})
```

受控编辑态传入 `editing` 布尔值，并可搭配 `showEditIcon: false` 由外部按钮控制进入/退出编辑。

## Props 与 Events

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` | 必填 | 当前已提交的文本值 |
| `editing` | `boolean` | 非受控 | 传入后由父组件控制编辑态；切为 `true` 时自动聚焦输入框 |
| `showEditIcon` | `boolean` | `true` | 展示态是否显示右侧编辑图标按钮 |
| `size` | `'small' \| 'middle' \| 'large'` | `'small'` | 容器高度与输入框尺寸（24 / 32 / 40px） |
| `variant` | `'borderless' \| 'outlined' \| 'filled'` | `'borderless'` | 编辑态输入框外观变体 |
| `gap` | `number` | `8` | 展示态文本与编辑按钮间距（px） |
| `placeholder` | `string` | — | 输入框占位文本 |
| `label` | `string` | — | 输入框 `aria-label` |
| `id` | `string` | — | 输入框 DOM `id` |
| `maxLength` | `number` | — | 最大字符长度 |
| `texts` | `{ edit?: string; reset?: string; submit?: string }` | `{ edit: 'Edit', reset: 'Reset', submit: 'Submit' }` | 编辑、重置、提交按钮的无障碍名称与原生提示 |

### Events（`onEmit`）

| 事件 | 负载 | 触发时机 |
| --- | --- | --- |
| `Changed` | `{ value: string }` | 点击提交按钮或在输入框内非组合态按 `Enter`（无 `Shift`）时触发 |
| `ValueChanging` | `{ value: string }` | 输入草稿变化或点击重置按钮时触发 |
| `EditingChanged` | `{ editing: boolean }` | 进入、提交或按 `Escape` 取消编辑态时触发 |

## 交互与边界说明

- **输入法组合保护（IME）**：在中文等输入法组合期间按 `Enter` 或 `Escape` 不会提前提交或取消编辑。
- **焦点管理**：进入编辑态及点击重置后自动保持焦点在 `<input>`；提交或按 `Escape` 取消且 `showEditIcon !== false` 时，焦点返回编辑按钮。
- **按钮行为**：仅当草稿与 `value` 不同时显示重置与提交按钮；在按钮上按 `Enter` 会执行按钮本身动作而不被输入框提交快捷键拦截。
- **当前子集范围**：未移植上游的自定义 `submitIcon`、细粒度 `classNames`/`styles`/`inputProps` 透传，以及 `Tooltip` 浮层提示（以原生 `title` + `aria-label` 替代）。
