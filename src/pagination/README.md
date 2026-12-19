# Pagination

原生 Effect UI 移植自 `@lobehub/ui@6.31.0` 的 `Pagination`。

## 实现与复用说明

- 所有分页按钮（上一页、下一页、页码、前后快速跳转、Go 按钮）复用 `effect/ui/kit` 的 `Button`，通过 `stylex.mjs` 在构建期解析 `@lobehub/ui/es/Pagination/style` 与 `marker.stylex` 的原子类。
- 页大小切换复用 `effect/ui/kit` 的 `Select`（支持 `disabled`、`small`/`middle` 尺寸、`width: auto` 与键盘导航/关闭返回焦点），未直接调用 `src/choices/index.ts` 的 `Select`（其当前不支持 `disabled`、`size` 和自适应宽度）。
- 快速跳转与 `simple` 模式页码输入复用 `effect/ui/kit` 的 `Input`，图标复用 `src/actions/index.ts` 的 `Icon`。

## 使用限制

- 受控优先：由父组件持有 `current`、`pageSize` 与 `total`，通过 `onChange(page, pageSize)`（页大小变化时若传入 `onPageSizeChange` 则优先触发之）回传已夹紧到 `[1, pageCount]` 的页码。
- `showQuickJumper.goButton` 支持 `boolean | string`；`components.sizeChanger` 自定义替换暂未开放。
- 同一视图中渲染多个 `Pagination` 时请传入不同的 `key`。
