import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Upload, UploadDragger, type UploadChangeInfo } from 'effect-lobe-ui'
import { settings, namesOf } from './settings'

const Msg = UiSchema.TaggedEnum({ Files: { names: Schema.String }, Change: { name: Schema.String } })
const Sample = Html.component({
  name: 'UploadSample',
  props: Schema.Struct({ dragger: Schema.Boolean }),
  model: Schema.Struct({ count: Schema.Number, names: Schema.String, changes: Schema.String }),
  message: Msg,
}).make({
  init: () => ({ count: 0, names: '', changes: '' }),
  update: {
    Files: ($, { names }) => $.evolve({ names, count: $.model.count + 1, changes: '' }),
    Change: ($, { name }) => $.evolve({ changes: $.model.changes + name }),
  },
  view: (h, model) => {
    const props = {
      ...settings,
      onFiles: (files: readonly File[]) => Msg.Files({ names: namesOf(files) }),
      onChange: ({ file, fileList }: UploadChangeInfo) =>
        Msg.Change({ name: `${file.name}/${fileList.length};` }),
    }
    return h.div.class('upload-sample').children(
      h.props.dragger
        ? [
            {
              ...UploadDragger(h, { ...props, title: '点击或拖放文件', description: 'TXT、图片或 JSON' }),
              key: 'drop',
            },
            {
              ...UploadDragger(h, { ...props, openFileDialogOnClick: false, children: '仅拖放' }),
              key: 'drop-only',
            },
            { ...UploadDragger(h, { ...props, disabled: true, children: '已禁用' }), key: 'disabled' },
          ]
        : h.div.children(
            { ...Upload(h, { ...props, multiple: true, children: '选择文件' }), key: 'files' },
            { ...Upload(h, { ...props, directory: true, children: '选择目录' }), key: 'directory' },
            { ...Upload(h, { ...props, disabled: true, children: '已禁用' }), key: 'disabled' },
          ),
      h.output
        .attrs({ 'data-changes': model.changes })
        .children(model.count ? `${model.count} · ${model.names}` : '未选择文件'),
    )
  },
})

export function mount() {
  const app = Layer.mergeAll(
    BrowserHost.mount(Sample, { dragger: false }, document.querySelector('#Upload .effect')!),
    BrowserHost.mount(Sample, { dragger: true }, document.querySelector('#UploadDragger .effect')!),
  )
  const fiber = Effect.runFork(Layer.launch(app))
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
