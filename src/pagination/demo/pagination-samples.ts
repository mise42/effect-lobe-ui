import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Button, Pagination } from 'effect-lobe-ui'
import { boundaryPresets, customPageSizes, formatTotal } from './pagination-data'
import type { RowName } from './pagination-main'

const Message = UiSchema.TaggedEnum({
  Changed: { page: Schema.Number, pageSize: Schema.Number },
  ChangedSecondary: { page: Schema.Number },
  SetTotal: { total: Schema.Number },
  ToggleHide: {},
})
type Msg = typeof Message.Type
type H = Html.H<Msg>

const Model = Schema.Struct({
  total: Schema.Number,
  page: Schema.Number,
  pageSize: Schema.Number,
  secondaryPage: Schema.Number,
  hideSingle: Schema.Boolean,
  changes: Schema.Number,
})
type Model = typeof Model.Type

const initial: Record<RowName, Model> = {
  basic: { total: 120, page: 1, pageSize: 10, secondaryPage: 1, hideSingle: false, changes: 0 },
  boundaries: { total: 0, page: 1, pageSize: 10, secondaryPage: 1, hideSingle: false, changes: 0 },
  'size-changer': { total: 120, page: 5, pageSize: 10, secondaryPage: 1, hideSingle: false, changes: 0 },
  'quick-jumper': { total: 60, page: 2, pageSize: 10, secondaryPage: 1, hideSingle: false, changes: 0 },
  simple: { total: 80, page: 3, pageSize: 10, secondaryPage: 2, hideSingle: false, changes: 0 },
  'small-less': { total: 200, page: 10, pageSize: 10, secondaryPage: 1, hideSingle: false, changes: 0 },
  'align-responsive': { total: 80, page: 4, pageSize: 10, secondaryPage: 1, hideSingle: false, changes: 0 },
  disabled: { total: 50, page: 3, pageSize: 10, secondaryPage: 1, hideSingle: false, changes: 0 },
}

const out = (h: H, text: string) => h.output.class('pg-log').attr('data-probe', 'state').children(text)

const views: Record<RowName, (h: H, m: Model) => View.Content<Msg>> = {
  basic: (h, m) =>
    h.div.class('pg-stack').children(
      Pagination(h, {
        key: 'basic',
        total: m.total,
        current: m.page,
        pageSize: m.pageSize,
        showSizeChanger: false,
        showQuickJumper: true,
        showTotal: formatTotal,
        onChange: (page, pageSize) => Message.Changed({ page, pageSize }),
      }),
      out(h, `page=${m.page} size=${m.pageSize} changes=${m.changes}`),
    ),
  boundaries: (h, m) =>
    h.div.class('pg-stack').children(
      h.div.class('pg-actions').children(
        ...boundaryPresets.map((n) =>
          Button(h, {
            label: `total=${n}`,
            onPress: Message.SetTotal({ total: n }),
          }),
        ),
        Button(h, {
          label: m.hideSingle ? '显示单页' : '隐藏单页',
          onPress: Message.ToggleHide(),
        }),
      ),
      Pagination(h, {
        key: 'boundaries',
        total: m.total,
        current: m.page,
        pageSize: m.pageSize,
        hideOnSinglePage: m.hideSingle,
        showTotal: formatTotal,
        onChange: (page, pageSize) => Message.Changed({ page, pageSize }),
      }),
      out(h, `total=${m.total} page=${m.page} size=${m.pageSize} hide=${String(m.hideSingle)}`),
    ),
  'size-changer': (h, m) =>
    h.div.class('pg-stack').children(
      Pagination(h, {
        key: 'size-changer',
        total: m.total,
        current: m.page,
        pageSize: m.pageSize,
        showLessItems: true,
        showSizeChanger: true,
        pageSizeOptions: customPageSizes,
        showTotal: formatTotal,
        onChange: (page, pageSize) => Message.Changed({ page, pageSize }),
      }),
      out(h, `page=${m.page} size=${m.pageSize}`),
    ),
  'quick-jumper': (h, m) =>
    h.div.class('pg-stack').children(
      Pagination(h, {
        key: 'quick-jumper',
        total: m.total,
        current: m.page,
        pageSize: m.pageSize,
        showSizeChanger: false,
        showQuickJumper: { goButton: '跳转' },
        onChange: (page, pageSize) => Message.Changed({ page, pageSize }),
      }),
      out(h, `page=${m.page}`),
    ),
  simple: (h, m) =>
    h.div.class('pg-stack').children(
      Pagination(h, {
        key: 'simple-edit',
        total: 80,
        current: m.page,
        pageSize: 10,
        simple: true,
        onChange: (page, pageSize) => Message.Changed({ page, pageSize }),
      }),
      Pagination(h, {
        key: 'simple-ro',
        total: 40,
        current: m.secondaryPage,
        pageSize: 10,
        simple: { readOnly: true },
        onChange: (page) => Message.ChangedSecondary({ page }),
      }),
      out(h, `simple=${m.page} readonly=${m.secondaryPage}`),
    ),
  'small-less': (h, m) =>
    h.div.class('pg-stack').children(
      Pagination(h, {
        key: 'small-less',
        total: m.total,
        current: m.page,
        pageSize: m.pageSize,
        size: 'small',
        showLessItems: true,
        showSizeChanger: true,
        onChange: (page, pageSize) => Message.Changed({ page, pageSize }),
      }),
      out(h, `page=${m.page} size=${m.pageSize}`),
    ),
  'align-responsive': (h, m) =>
    h.div.class('pg-stack').children(
      Pagination(h, {
        key: 'align-responsive',
        total: m.total,
        current: m.page,
        pageSize: m.pageSize,
        align: 'end',
        responsive: true,
        showSizeChanger: false,
        onChange: (page, pageSize) => Message.Changed({ page, pageSize }),
      }),
      out(h, `page=${m.page}`),
    ),
  disabled: (h, m) =>
    h.div.class('pg-stack').children(
      Pagination(h, {
        key: 'disabled',
        total: m.total,
        current: m.page,
        pageSize: m.pageSize,
        disabled: true,
        showSizeChanger: true,
        showQuickJumper: { goButton: true },
        onChange: (page, pageSize) => Message.Changed({ page, pageSize }),
      }),
      out(h, `changes=${m.changes}`),
    ),
}

const row = (name: RowName) =>
  Html.component({
    name: `Pagination-${name}`,
    model: Model,
    message: Message,
  }).make({
    init: () => initial[name],
    update: {
      Changed: ($, { page, pageSize }) =>
        $.evolve({ page, pageSize, changes: $.model.changes + 1 }),
      ChangedSecondary: ($, { page }) => $.evolve({ secondaryPage: page }),
      SetTotal: ($, { total }) => {
        const maxPage = Math.max(1, Math.ceil(total / $.model.pageSize))
        return $.evolve({ total, page: Math.min($.model.page, maxPage) })
      },
      ToggleHide: ($) => $.evolve({ hideSingle: !$.model.hideSingle }),
    },
    view: views[name],
  })

export function mount(names: readonly RowName[]) {
  const layers = names.map((name) =>
    BrowserHost.mount(row(name), {}, document.querySelector(`#${name} .effect`)!),
  )
  const fiber = Effect.runFork(Layer.launch(Layer.mergeAll(...(layers as [Layer.Layer<never>]))))
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount(names))
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
