import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { CodeEditor } from 'effect-lobe-ui'
import { initial, snippet } from './data'

const Message = UiSchema.TaggedEnum({ Edit: { value: Schema.String }, Reset: {} })
const Demo = Html.component({
  name: 'CodeEditorDemo',
  model: Schema.Struct({ value: Schema.String, edits: Schema.Number }),
  message: Message,
}).make({
  init: () => ({ value: initial, edits: 0 }),
  update: {
    Edit: ($, { value }) => $.evolve({ value, edits: $.model.edits + 1 }),
    Reset: ($) => $.evolve({ value: initial, edits: 0 }),
  },
  view: (h, { value, edits }) =>
    h.div.class('editor-samples').children(
      CodeEditor(h, {
        ariaLabel: 'JavaScript',
        language: 'javascript',
        variant: 'outlined',
        height: 128,
        value,
        onValueChange: (value) => Message.Edit({ value }),
        highlight: (source, language) =>
          language === 'javascript'
            ? source.split(/(\bconst\b|'[^'\n]*')/).map((text) => ({
                text,
                className:
                  text === 'const' ? 'editor-keyword' : text.startsWith("'") ? 'editor-string' : undefined,
              }))
            : [],
      }),
      CodeEditor(h, { ariaLabel: 'Plain text', variant: 'filled', placeholder: '输入代码…' }),
      CodeEditor(h, { ariaLabel: 'Read only', defaultValue: snippet, readOnly: true }),
      h.div.children(h.button.on('click', () => Message.Reset()).children('Reset'), ` · ${edits} edits`),
    ),
})

export function mount() {
  const slot = document.querySelector('#CodeEditor .effect')!
  const fiber = Effect.runFork(Layer.launch(BrowserHost.mount(Demo, {}, slot)))
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
