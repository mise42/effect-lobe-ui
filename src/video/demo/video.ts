import 'effect-lobe-ui/style.css'
import '../../../demo/lab.css'
import { Effect, Layer, Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Video, VideoEmbed, type VideoPlayer } from 'effect-lobe-ui'
import { playback, chapters, embed, fallback, broken } from './samples'

const native = new URLSearchParams(location.search).has('native')
if (native) {
  document.body.classList.add('native')
  document.querySelector('h1')!.textContent = 'Effect UI'
  const link = document.querySelector('footer a')!
  link.setAttribute('href', '?')
  link.textContent = 'Compare both ↗'
}
const theme = document.querySelector<HTMLButtonElement>('#theme')!
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
  theme.textContent = dark ? 'Light' : 'Dark'
}
const Message = UiSchema.TaggedEnum({ Toggle: {}, Switch: {}, Report: { label: Schema.String } })
const ref = (player: VideoPlayer | null) => {
  document.dispatchEvent(new CustomEvent('video-ref', { detail: player }))
}
const samples = ['Playback', 'Chapters', 'Embed', 'Unsupported', 'Error'].map((name, i) => {
  const row = document.createElement('section')
  row.id = name
  row.innerHTML = `<h2><small>0${i + 1}</small>${name}</h2><div class="reference"></div><div class="effect"></div>`
  document.querySelector('#matrix')!.append(row)
  const Sample = Html.component({
    name: `Video${name}Demo`,
    message: Message,
    model: Schema.Struct({ show: Schema.Boolean, failed: Schema.Boolean, label: Schema.String }),
  }).make({
    init: () => ({ show: true, failed: false, label: '' }),
    update: {
      Toggle: ($) => $.evolve({ show: !$.model.show }),
      Switch: ($) => $.evolve({ failed: !$.model.failed }),
      Report: ($, { label }) => $.evolve({ label }),
    },
    view: (h, { show, label, failed }) => {
      if (name === 'Embed') return VideoEmbed(h, embed)
      if (name === 'Unsupported') return VideoEmbed(h, fallback)
      if (name === 'Error') return Video(h, broken)
      if (name === 'Chapters') return Video(h, chapters)
      return h.div.children(
        show &&
          Video(h, {
            ...playback,
            src: failed ? broken.src : playback.src,
            ref,
            onPlay: () => Message.Report({ label: 'Playing' }),
            onPause: () => Message.Report({ label: 'Paused' }),
            onEnded: () => Message.Report({ label: 'Ended' }),
          }),
        native &&
          h.div
            .style({ display: 'flex', gap: '8px', marginTop: '10px' })
            .children(
              h.button.on('click', Message.Toggle()).children(show ? '卸载' : '挂载'),
              show && h.button.on('click', Message.Switch()).children(failed ? '恢复视频' : '无效视频'),
              h.output(label),
            ),
      )
    },
  })
  return BrowserHost.mount(Sample, {}, row.querySelector('.effect')!)
})
if (!native) import('./reference').then(({ render }) => render())
Effect.runFork(Layer.launch(Layer.mergeAll(...(samples as [(typeof samples)[number], ...typeof samples]))))
