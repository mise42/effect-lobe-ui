# Effect Lobe UI

`effect-lobe-ui` 是基于 Lobe UI 的非官方 Effect 移植，与 LobeHub 没有关联，也未获得 LobeHub 背书。LobeHub 的名称和品牌归 LobeHub 所有。

原生 `effect/ui/html` 和 `effect/ui/kit` 组件，通过 `BrowserHost` 挂载，不注册 Custom Elements。对照 `@lobehub/ui@6.31.0`。运行 `pnpm run build:lib` 后查看 `lib/COMPONENTS.md` 和 `lib/COVERAGE.md`。新增组件见 [贡献说明](CONTRIBUTING.md)。

## 安装与调用

发布后，可通过 `pnpm add effect-lobe-ui@next effect@4.2.1 effect-table@0.3.0` 安装候选版。稳定版使用 `latest`。包内含预构建的 ESM、声明和 CSS，无需在安装时运行构建脚本。

维护者按下文安装开发依赖后运行 `pnpm run pack:ready`，再用 `pnpm run test:package release/2.0.0-rc.1/effect-lobe-ui-2.0.0-rc.1.tgz` 验证。重复构建前请先移走上一次生成的同版本目录。

宿主运行 `pnpm add effect@4.2.1 effect-table@0.3.0 ./effect-lobe-ui-2.0.0-rc.1.tgz`，将最后一项替换为本地包路径或经核验的版本附件地址。Git 用户应选取以 `release/<版本>/package/` 内容为根的预构建版本，固定到完整提交 ID。两种方式均不在安装时编译组件库。源码分支需要开发工具，`dist/` 仅供演示，不能代替库包。

演示中的人物、联系方式和组织均作为虚构示例使用。图片和媒体地址可能触发浏览器请求；Citation 加载站点图标时会向 `icons.duckduckgo.com` 发送目标主机名，视频可以嵌入 YouTube 或 Vimeo 播放器。请勿传入私有主机名或敏感链接。

宿主直接安装 `effect@4.2.1`、`effect-table@0.3.0` 和本地 tgz。两项是必需 peer，表格和宿主共享 `effect@~4.2.1`。宿主负责业务数据请求，不带 React、Motion、Lobe JS 或 StyleX JS。

```ts
import 'effect-lobe-ui/style.css'
import { Select, DropdownMenu } from 'effect-lobe-ui'

// 在 view 外构造一次；每次渲染由父组件提供最新选项和消息处理器。
const Picker = Select('Color')
const Menu = DropdownMenu('Options')
// 在 view 内：Picker(h, { props: { items, value }, onEmit: { Picked } })
// Menu(h, { props: { items }, onEmit: { Picked } })
```

`items` 是只读 `{label: string, value: string}[]`，`Picked` 提供 `value`。受控值失效时由宿主清空或重选。实际示例见 `demo/experiments.ts`。`Button.loading` 防重复触发且保留键盘焦点，永久不可用用 `disabled`。`Form` 接收 `fields`、可选 `footer` 和 `onSubmit`；字段和 Schema 校验见 `demo/samples.ts`。`Table` 按 `key`（默认标题）取值，`rowKey` 应唯一稳定，`emptyText` 设置空态。`virtual: true` 使用固定 38px 行，不适合换行；受控行模型可用 `Table.Column` 和 `Table.render`。`Text` 的溢出提示占用 `onMount`，不要覆盖。布局自定义样式传 `options.style`。

## 消息由子组件发给所在的 Host

在父组件的 view 中用 `ToastHost(h, { content: [Child(h, {})] })` 包住发送组件。子组件在 update 里向 `effect/ui/kit` 的 `ToastProvider` 发消息。绘制 Host 的组件自己不能向这个 Host 发送。示例见 `src/messaging/demo/messaging-samples.ts`。

```ts
// 开始和完成分别在两个 update 分支中发送
$.send(ToastProvider, toast.loading({ id: 'sync', title: '同步中' }))
$.send(ToastProvider, toast.update('sync', { type: 'success', title: '同步完成', duration: 3000 }))
```

同 ID 再次显示会原位替换并重置计时，不移至栈顶。`update` 只改指定字段，加载完成要显式给出非零 `duration`；`dismiss(id)` 后迟到的更新不会重新打开。默认右下角、最多显示 5 条、5 秒消失，悬停或聚焦暂停，F6 进出，Esc 关闭当前项。暂不支持全局命令式调用、`toast.promise`、操作按钮、富文本及自定义门户容器。

`Tooltip` 由父组件控制 `open`，用 `TooltipGroup` 共享延迟。触发器限按钮，需提供可访问名称，额外说明用 `describesTrigger`。`ActionIcon` 只提供无边框款，可直接作 Menu、Popover 或 Tooltip 的触发器；`title` 用浏览器原生提示。

## 抽屉与异步确认

`Drawer` 的 `open` 归父组件管理，同级抽屉使用不同 `key`。支持四向和嵌套，暂不提供自定义推移距离、侧栏模式及自定义容器。`Confirm` 对应上游 `confirmModal`，同步场景可用 `Modal`。异步场景由宿主创建 `ConfirmAction.toLayer(({ action }) => …)`，返回 `Effect<void, ConfirmActionError>`，挂载时用 `Layer.provide` 注入，见 `src/overlays/demo/` 下的 `overlays-main.ts` 和 `overlays-native.ts`。

确认框初始聚焦取消。为避免重复执行及误判取消，提交期间禁止重复确认，也不允许取消、关闭按钮或 Esc 关闭。宿主应为可能挂起的请求设置超时。失败时显示 `ConfirmActionError.message` 并允许重试，成功才关闭并发出 `Confirmed`。

## 控件、加载状态与图片

`Input` 默认浅色 outlined、暗色 filled，显式 `variant` 优先。`Segmented` 受控，选中态使用背景过渡，暂不模拟滑动指示器。`ImagePreview` 仅覆盖 `Image` 的缩略图、加载与失败状态及预览对话框，传 `src`、`alt` 和可选 `previewSrc`。

`Progress` 同级实例必须使用不同且稳定的 `key`。`percent: null` 映射到 Kit 的 `value: null`，表示进度未知，属于可选扩展。用 `label` 或 `ariaLabel` 命名。`Spin` 加载内容保留原节点并设置 `aria-busy`，`Skeleton` 可传隐藏标签。`Empty` 交互使用原生按钮。加载动画遵循减少动态效果偏好。

## 样式会影响整个文档

单一 `style.css` 合并上游 theme、global、style 和本库控件规则。`src/controls/stylex.mjs` 在构建期提取 Button、Input、Segmented 的 StyleX 类，其他控件复用主题变量。上游 `theme.css` 在 `:root` 和 `[data-theme]` 设置变量，在 body 和主题容器设置字体、行高、颜色，并设置链接状态。`global.css` 设置 html 滚动行为、html/body 宽高、body 背景、边距、溢出与排版，重置标题、段落、列表、表格、表单、代码、选区、隐藏和焦点样式，并对 `*` 设置盒模型及滚动条。两个挂载点不隔离 CSS。同页优先统一主题和加载顺序，需要严格隔离时使用独立文档。第三方许可见 `LICENSE.lobe-ui` 和 `THIRD_PARTY_NOTICES.md`。

## 开发与验证

使用 Node 26 和 `package.json` 锁定的 pnpm 12.30.1。本地先运行 `pnpm install --frozen-lockfile`、`pnpm exec playwright install --with-deps --only-shell chromium firefox webkit`、`pnpm run build`。

`pnpm run dev` 启动展示页，`?native` 跳过 React 对照，`?lab` 展示动态选项、异步校验、多选、日期范围与万行表格。浏览器测试使用最近一次构建的 dist。Vite+ 缓存库生成、类型检查和 Vite 8/Rolldown 站点构建；用 `pnpm exec vp run --dry-run site` 检查命中，`pnpm exec vp run --no-cache site` 强制重建。测试、npm 打包和安装验证每次实际执行。

```sh
pnpm test
# 单独复跑某组，例如：
pnpm run test:components controls
pnpm run test:package
```


`pnpm run check` 用与 Vite+ 同版本的原版 `tsrs` 全量检查组件和演示。库构建清空旧声明后用 `tsrs` 重新生成，保留 `noEmitOnError`。两步只用 Vite+ 任务缓存，不复用 `.tsbuildinfo`。升级 Vite+ 时同步核对直接依赖的 `tsrs` 版本。

`pnpm run check:effect` 按需下载并运行独立的 Effect 补丁版 `tsrs`，不修改本地编译器。它将未处理的 Effect 视为错误，允许本库使用实验性的 Effect UI API。默认构建和打包不依赖它。

`test:package` 用微软 TypeScript 7.1.2 独立检查源码、重新生成声明，补齐 ESM 扩展名后逐文件比对真实安装包。打包测试还核验 tar 文件、导出、CSS、单份依赖、ESM、TS 5.9 NodeNext/Bundler 和 TS 7.1.2 严格 Bundler 消费。TS 5.9 直接检查 Effect 自身声明会触发 TS2589，因此只检查消费代码及本库声明。版本升级须重跑全部验证。

## 验收标准

以设计风格接近一致为准。并排检查明暗主题的色彩、字号层级、间距、圆角及展开、悬停、聚焦、禁用、错误状态。对照截图差异只作排查信号，默认与展开态分开测量，不设固定像素数或百分比门槛。明显差异查明原因并说明影响，保留合理改进，只有独立复现并确认违反预期才判断上游缺陷。自身回归、功能、键盘、焦点与可访问性检查仍须通过。

## 许可与再分发

本项目自有代码采用 MIT 许可，见 [LICENSE](LICENSE)。这是独立的 Effect UI 移植版。再分发时请一并保留 `LICENSE`、`LICENSE.lobe-ui` 和 `THIRD_PARTY_NOTICES.md` 中的版权、许可及免责声明。组件、样式、图标和数据的适配说明见第三方声明。宿主如打包其他依赖，还需随附相应许可。演示站的依赖清单见构建生成的 `dist/BUNDLED_LICENSES.md`。
