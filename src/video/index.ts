// Adapted from Lobe UI 6.31 Video and VideoEmbed (MIT, see LICENSE.lobe-ui).
import { Effect, Queue, Schema, Stream } from 'effect'
import { Component, Mount, UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Icon } from '../actions'
import { classes as c } from '../../lib/styles/video'

const Section = Schema.Struct({ start: Schema.Number, title: Schema.String })
const Marker = Schema.Struct({
  time: Schema.Number,
  key: Schema.optional(Schema.Union([Schema.String, Schema.Number])),
  color: Schema.optional(Schema.String),
  label: Schema.optional(Schema.String),
  content: Schema.optional(Schema.String),
})
export type VideoSection = typeof Section.Type
export type VideoMarker = typeof Marker.Type
const State = Schema.Struct({
  status: Schema.Literals(['loading', 'ready', 'error']),
  time: Schema.Number,
  duration: Schema.Number,
  rate: Schema.Number,
  size: Schema.optional(Schema.Struct({ width: Schema.Number, height: Schema.Number })),
  paused: Schema.Boolean,
  muted: Schema.Boolean,
  captions: Schema.Boolean,
  activeMarkers: Schema.Array(Marker),
  activeSection: Schema.optional(Section),
})
export type VideoState = typeof State.Type
export interface VideoPlayer {
  readonly root: HTMLDivElement | null
  readonly video: HTMLVideoElement | null
  getState(): VideoState
  subscribe(listener: (state: VideoState) => void): () => void
  play(): Promise<void>
  pause(): void
  toggle(): void
  seek(seconds: number): void
  step(frames: number): void
  setMuted(muted: boolean): void
  toggleMute(): void
  setRate(rate: number): void
  setCaptions(captions: boolean): void
  requestFullscreen(): Promise<void>
}

type Style = Readonly<Record<string, string>>
interface Slots<K extends string> {
  className?: string
  style?: Style
  classNames?: Partial<Record<K, string>>
  styles?: Partial<Record<K, Style>>
}
type Ref = (player: VideoPlayer | null) => void
type Retry = () => void | Promise<unknown>
export interface VideoProps<Msg> extends Slots<'root' | 'frame' | 'controls' | 'timeline'> {
  key?: string
  src: string
  poster?: string
  autoPlay?: boolean
  loop?: boolean
  preload?: HTMLVideoElement['preload']
  muted?: boolean
  defaultPlaybackRate?: number
  playbackRates?: readonly number[]
  captions?: boolean
  sections?: readonly VideoSection[]
  markers?: readonly VideoMarker[]
  fps?: number
  frameStep?: boolean
  thumbnails?: boolean
  width?: number | string
  height?: number | string
  maxHeight?: number
  overlay?: (state: VideoState) => View.Input<Msg>
  ref?: Ref
  onRetry?: Retry
  onPlay?: () => Msg
  onPause?: () => Msg
  onEnded?: () => Msg
  onError?: () => Msg
  onTimeUpdate?: (seconds: number) => Msg
  onRateChange?: (rate: number) => Msg
  onMutedChange?: (muted: boolean) => Msg
  onMarkerClick?: (marker: VideoMarker) => Msg
}

const Props = Schema.Struct({
  src: Schema.String,
  fps: Schema.Number,
  muted: Schema.Boolean,
  rate: Schema.Number,
  captions: Schema.Boolean,
  rates: Schema.Array(Schema.Number),
  sections: Schema.Array(Section),
  markers: Schema.Array(Marker),
  ref: Schema.UndefinedOr(Schema.declare<Ref>((v): v is Ref => typeof v === 'function')),
  retry: Schema.UndefinedOr(Schema.declare<Retry>((v): v is Retry => typeof v === 'function')),
})
const Events = UiSchema.TaggedEnum({
  Play: {},
  Pause: {},
  Ended: {},
  Error: {},
  Time: { time: Schema.Number },
  Rate: { rate: Schema.Number },
  Mute: { muted: Schema.Boolean },
  Marker: { marker: Marker },
})
const Model = Schema.Struct({
  state: State,
  visible: Schema.Boolean,
  fullscreen: Schema.Boolean,
  retrying: Schema.Boolean,
  hover: Schema.optional(
    Schema.Struct({ x: Schema.Number, time: Schema.Number, marker: Schema.optional(Marker) }),
  ),
})
const Message = UiSchema.TaggedEnum({ Sync: Model.fields, Notify: { event: Events } })
const start = ({ rate, muted, captions }: typeof Props.Type): VideoState => ({
  status: 'loading',
  time: 0,
  duration: 0,
  rate,
  muted,
  captions,
  paused: true,
  activeMarkers: [],
})
const frameOf = (time: number, fps: number) => Math.floor(time * fps + 1e-6)
const sectionAt = (sections: readonly VideoSection[], time: number) => {
  for (let i = sections.length - 1; i >= 0; i--) if (sections[i].start <= time + 0.01) return sections[i]
}
const format = (time: number) => {
  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')
  const mins = Math.floor(time / 60)
  return `${mins >= 60 ? `${Math.floor(mins / 60)}:${pad(mins % 60)}` : mins}:${pad(time % 60)}`
}
const color = ({ color = 'info' }: VideoMarker) =>
  ['success', 'warning', 'error', 'info'].includes(color) ? `var(--lobe-color-${color})` : color

const Media = Mount.makeStream(
  'VideoMedia',
  { args: Props.fields },
  (root: HTMLDivElement, initial, changes) =>
    Stream.callback<typeof Message.Type>((queue) =>
      Effect.gen(function* () {
        const video = root.querySelector('video')!
        const frame = video.parentElement!
        const track = frame.querySelector<HTMLElement>('.lobe-video__track')!
        const controller = new AbortController()
        const options = { signal: controller.signal }
        const subscribers = new Set<(state: VideoState) => void>()
        let args = initial
        let state = start(initial)
        let timer: number | undefined
        let callback: number | undefined
        let painted: number | undefined
        let hover: (typeof Model.Type)['hover']
        let retrying = false
        let active = false
        const visible = () =>
          active ||
          state.paused ||
          state.status !== 'ready' ||
          frame.matches(':has(:focus-visible), :has(select:focus)')
        const sync = () =>
          Queue.offerUnsafe(
            queue,
            Message.Sync({
              state,
              visible: visible(),
              fullscreen: document.fullscreenElement === root,
              hover,
              retrying,
            }),
          )
        const notify = (event: typeof Events.Type) => Queue.offerUnsafe(queue, Message.Notify({ event }))
        const refresh = (time = video.currentTime) => {
          const markers = args.markers.filter(
            (m) => m.content !== undefined && m.time <= time + 0.5 / args.fps && time < m.time + 2,
          )
          const latest = Math.max(...markers.map((m) => m.time))
          state = {
            time,
            muted: video.muted,
            paused: video.paused,
            rate: video.playbackRate,
            captions: state.captions,
            duration: Number.isFinite(video.duration) ? video.duration : 0,
            status: video.error ? 'error' : video.readyState >= 1 ? 'ready' : 'loading',
            size: video.videoHeight ? { width: video.videoWidth, height: video.videoHeight } : undefined,
            activeSection: sectionAt(args.sections, time),
            activeMarkers: markers.filter((m) => m.time === latest),
          }
          sync()
          for (const listener of subscribers) listener(state)
        }
        const wake = () => {
          clearTimeout(timer)
          if (!active) {
            active = true
            sync()
          }
          timer = window.setTimeout(sleep, 2000)
        }
        function sleep() {
          clearTimeout(timer)
          active = false
          sync()
        }
        function cancel() {
          if (callback === undefined) return
          if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(callback)
          else cancelAnimationFrame(callback)
          callback = undefined
        }
        function tick(_now: number, metadata?: VideoFrameCallbackMetadata) {
          callback = undefined
          if (video.paused || options.signal.aborted) return
          painted = metadata?.mediaTime
          refresh(painted)
          schedule()
        }
        function schedule() {
          if (callback === undefined && !options.signal.aborted && !video.paused)
            callback = video.requestVideoFrameCallback
              ? video.requestVideoFrameCallback(tick)
              : requestAnimationFrame(tick)
        }
        const atEnd = () => video.ended || video.currentTime >= video.duration - 0.5 / args.fps
        const player: VideoPlayer = {
          get root() {
            return options.signal.aborted ? null : root
          },
          get video() {
            return options.signal.aborted ? null : video
          },
          getState: () => state,
          subscribe(listener) {
            if (!options.signal.aborted) subscribers.add(listener)
            return () => subscribers.delete(listener)
          },
          async play() {
            await player.video?.play()
          },
          pause: () => player.video?.pause(),
          toggle() {
            if (!player.video) return
            if (!video.paused) return video.pause()
            if (atEnd()) player.seek(0)
            void player.play().catch(() => {
              if (player.video) refresh()
            })
          },
          seek(seconds) {
            if (!player.video || !Number.isFinite(seconds)) return
            painted = undefined
            video.currentTime = Math.max(
              0,
              Math.min(seconds, Number.isFinite(video.duration) ? video.duration : Infinity),
            )
            refresh()
          },
          step(frames) {
            const from = video.paused ? video.currentTime : (painted ?? video.currentTime)
            player.pause()
            player.seek((frameOf(from, args.fps) + frames + 0.5) / args.fps)
          },
          setMuted(muted) {
            if (player.video) video.muted = muted
          },
          toggleMute: () => player.setMuted(!video.muted),
          setRate(rate) {
            if (player.video) video.playbackRate = rate
          },
          setCaptions(captions) {
            if (!player.video) return
            state = { ...state, captions }
            refresh()
          },
          async requestFullscreen() {
            await player.root?.requestFullscreen?.()
          },
        }
        const fullscreen = () => {
          const change =
            document.fullscreenElement === root ? document.exitFullscreen() : player.requestFullscreen()
          void change.catch(sync)
        }
        const retry = async () => {
          if (retrying) return
          const source = args.src
          retrying = true
          sync()
          try {
            await args.retry?.()
            if (source === args.src) player.video?.load()
          } catch {
            if (player.video && source === args.src) notify(Events.Error())
          } finally {
            retrying = false
            if (player.video) refresh()
          }
        }
        const key = (event: KeyboardEvent) => {
          const target = event.target as HTMLElement
          if (
            state.status !== 'ready' ||
            event.ctrlKey ||
            event.altKey ||
            event.metaKey ||
            target.closest('input, textarea, select, [role=menuitem], [contenteditable=true]') ||
            (target.closest('button') && event.key === ' ')
          )
            return
          const k = event.key.toLowerCase()
          switch (k) {
            case ' ':
            case 'k':
              player.toggle()
              break
            case ',':
            case '.':
              player.step(k === '.' ? 1 : -1)
              break
            case 'arrowleft':
            case 'arrowright':
              player.seek(state.time + (k === 'arrowleft' ? -1 : 1) * (event.shiftKey ? 5 : 1))
              break
            case 'j':
            case 'l': {
              const i = args.rates.findIndex((r) => r >= video.playbackRate)
              const next = (i < 0 ? args.rates.length - 1 : i) + (k === 'l' ? 1 : -1)
              if (args.rates.length)
                player.setRate(args.rates[Math.max(0, Math.min(next, args.rates.length - 1))])
              break
            }
            case 'm':
              player.toggleMute()
              break
            case 'c':
              player.setCaptions(!state.captions)
              break
            case 'f':
              fullscreen()
              break
            default:
              return
          }
          event.preventDefault()
        }
        root.addEventListener('keydown', key, options)
        root.addEventListener(
          'click',
          (event) => {
            const button = (event.target as Element).closest<HTMLElement>('[data-video-action]')
            if (!button || button.closest('.lobe-video') !== root) return
            switch (button.dataset.videoAction) {
              case 'surface':
                if (event.pointerType === 'touch' && !visible()) return wake()
                wake()
                player.toggle()
                break
              case 'play':
                player.toggle()
                break
              case 'mute':
                player.toggleMute()
                break
              case 'prev':
                player.step(-1)
                break
              case 'next':
                player.step(1)
                break
              case 'fullscreen':
                fullscreen()
                break
              case 'caption':
                player.setCaptions(!state.captions)
                break
              case 'retry':
                void retry()
                break
              case 'marker': {
                const marker = args.markers[Number(button.dataset.index)]
                player.pause()
                player.seek(marker.time)
                notify(Events.Marker({ marker }))
                break
              }
            }
          },
          options,
        )
        root.addEventListener(
          'change',
          (event) => {
            const select = event.target as HTMLSelectElement
            if (select.dataset.videoAction === 'rate') player.setRate(Number(select.value))
            if (select.dataset.videoAction === 'section') player.seek(Number(select.value))
          },
          options,
        )
        frame.querySelector('[data-video-surface]')!.addEventListener('dblclick', fullscreen, options)
        frame.addEventListener(
          'pointermove',
          (e) => {
            if (e.pointerType !== 'touch') wake()
          },
          options,
        )
        frame.addEventListener(
          'pointerleave',
          (e) => {
            if (e.pointerType !== 'touch') sleep()
          },
          options,
        )
        frame.addEventListener('focusin', sync, options)
        frame.addEventListener('focusout', sync, options)
        document.addEventListener('fullscreenchange', sync, options)
        const scrub = (e: PointerEvent) => {
          if (!state.duration) return
          const rect = track.getBoundingClientRect()
          const x = e.clientX - rect.left
          const seconds = Math.min(1, Math.max(0, x / rect.width)) * state.duration
          if (track.hasPointerCapture(e.pointerId)) player.seek(seconds)
          if (e.pointerType === 'touch') return
          const marker = args.markers.find((m) => Math.abs(m.time - seconds) < 0.012 * state.duration)
          hover = { x: Math.max(88, Math.min(rect.width - 88, x)), time: marker?.time ?? seconds, marker }
          sync()
        }
        track.addEventListener(
          'pointerdown',
          (e) => {
            if (e.button !== 0 || (e.target as Element).closest('button')) return
            track.setPointerCapture(e.pointerId)
            scrub(e)
          },
          options,
        )
        track.addEventListener('pointermove', scrub, options)
        track.addEventListener(
          'pointerleave',
          () => {
            hover = undefined
            sync()
          },
          options,
        )
        video.addEventListener(
          'play',
          () => {
            refresh()
            schedule()
            notify(Events.Play())
          },
          options,
        )
        video.addEventListener(
          'pause',
          () => {
            cancel()
            if (
              painted !== undefined &&
              !atEnd() &&
              !video.seeking &&
              Math.abs(video.currentTime - painted) > 0.001
            )
              video.currentTime = painted
            painted = undefined
            refresh()
            notify(Events.Pause())
          },
          options,
        )
        video.addEventListener(
          'ended',
          () => {
            cancel()
            refresh()
            notify(Events.Ended())
          },
          options,
        )
        video.addEventListener(
          'error',
          () => {
            cancel()
            refresh()
            notify(Events.Error())
          },
          options,
        )
        video.addEventListener('loadedmetadata', () => refresh(), options)
        video.addEventListener(
          'seeked',
          () => {
            painted = undefined
            refresh()
          },
          options,
        )
        video.addEventListener('timeupdate', () => notify(Events.Time({ time: video.currentTime })), options)
        let muted = initial.muted,
          rate = initial.rate
        video.addEventListener(
          'volumechange',
          () => {
            if (muted === video.muted) return
            muted = video.muted
            refresh()
            notify(Events.Mute({ muted }))
          },
          options,
        )
        video.addEventListener(
          'ratechange',
          () => {
            if (rate === video.playbackRate) return
            rate = video.defaultPlaybackRate = video.playbackRate
            refresh()
            notify(Events.Rate({ rate }))
          },
          options,
        )
        video.muted = muted
        video.defaultPlaybackRate = video.playbackRate = rate
        refresh()
        schedule()
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            controller.abort()
            clearTimeout(timer)
            cancel()
            subscribers.clear()
            video.pause()
            video.removeAttribute('src')
            video.load()
            args.ref?.(null)
          }),
        )
        initial.ref?.(player)
        yield* Effect.forkScoped(
          Stream.runForEach(changes, (next) =>
            Effect.sync(() => {
              const prev = args
              args = next
              if (prev.ref !== next.ref) {
                prev.ref?.(null)
                next.ref?.(player)
              }
              if (prev.src !== next.src) {
                cancel()
                painted = undefined
                hover = undefined
                refresh()
                schedule()
              } else if (
                prev.sections !== next.sections ||
                prev.markers !== next.markers ||
                prev.fps !== next.fps
              )
                refresh()
            }),
          ),
        )
      }),
    ),
)

const Player = Html.component({
  name: 'Video',
  props: Props,
  model: Model,
  message: Message,
  events: Events,
}).make({
  init: ({ props }) => ({ state: start(props), visible: true, fullscreen: false, retrying: false }),
  update: {
    Sync: ($, { _tag, ...model }) => $.evolve(model),
    Notify: ($, { event }) => $.evolve({}).emit(event),
  },
  parts: (p, model) => ({ ...model, root: p.part('div', (b) => b.onMount(Media(p.props))) }),
})

const Preview = Mount.make(
  'VideoPreview',
  { args: { time: Schema.Number } },
  (video: HTMLVideoElement, initial, changes) => {
    video.muted = true
    video.currentTime = initial.time
    return Stream.runForEach(changes, ({ time }) =>
      Effect.sync(() => {
        video.currentTime = time
      }),
    ).pipe(
      Effect.ensuring(
        Effect.sync(() => {
          video.removeAttribute('src')
          video.load()
        }),
      ),
      Effect.as(Component.noop),
    )
  },
)
const dimension = (n?: number | string) => (typeof n === 'number' ? `${n}px` : n)

export function Video<Msg>(h: Html.H<Msg>, options: VideoProps<Msg>) {
  const {
    src,
    fps = 30,
    markers = [],
    playbackRates: rates = [0.5, 1, 1.5, 2],
    classNames: names,
    styles,
    frameStep,
    maxHeight,
    ref,
    onRetry: retry,
  } = options
  const sections = [...(options.sections ?? [])].sort((a, b) => a.start - b.start)
  return Player(h, {
    key: options.key,
    props: {
      src,
      fps,
      markers,
      sections,
      rates,
      ref,
      retry,
      muted: options.muted ?? false,
      captions: options.captions ?? true,
      rate: options.defaultPlaybackRate ?? 1,
    },
    onEmit: {
      Play: () => options.onPlay?.(),
      Pause: () => options.onPause?.(),
      Ended: () => options.onEnded?.(),
      Error: () => options.onError?.(),
      Time: ({ time }) => options.onTimeUpdate?.(time),
      Rate: ({ rate }) => options.onRateChange?.(rate),
      Mute: ({ muted }) => options.onMutedChange?.(muted),
      Marker: ({ marker }) => options.onMarkerClick?.(marker),
    },
    view: ({ root, state, visible, fullscreen, hover, retrying }) => {
      const { size, duration, time, rate, paused, muted, captions, activeSection, activeMarkers, status } =
        state
      const aspect = size ? size.width / size.height : 16 / 9
      const capped = maxHeight === undefined ? undefined : Math.max(480, Math.round(maxHeight * aspect))
      const sizing = capped
        ? { maxWidth: `${capped}px`, width: '100%' }
        : { width: dimension(options.width), height: dimension(options.height) }
      const ready = status === 'ready'
      const readout = `${format(time)} / ${format(duration)}`
      const pct = (t: number) => (duration ? (100 * t) / duration : 0)
      const icon = (d: string, size = 16, fill = false) =>
        Icon(h, { size, icon: [['path', { d, fill: fill ? 'currentColor' : 'none' }]] })
      const play = 'M6 4 20 12 6 20Z'
      const button = (action: string, label: string, shortcut: string, d: string, pressed?: boolean) =>
        h.button
          .class(pressed ? c.active : c.barButton)
          .disabled(!ready)
          .attrs({
            type: 'button',
            'data-video-action': action,
            'aria-label': label,
            title: `${label} (${shortcut})`,
            'aria-pressed': pressed === undefined ? undefined : pressed ? 'true' : 'false',
          })
          .children(icon(d, 16, action === 'play'))
      const bounds = [
        0,
        ...new Set(sections.map((s) => s.start).filter((t) => t > 0 && t < duration)),
        duration,
      ]
      const timeline = h.div
        .class('lobe-video__timeline', c.timeline, names?.timeline)
        .style(styles?.timeline ?? {})
        .children(
          h.div
            .class('lobe-video__track', c.track)
            .attrs({
              role: 'slider',
              'aria-label': 'Seek',
              'aria-valuemin': '0',
              'aria-valuemax': String(Math.round(duration)),
              'aria-valuenow': String(Math.round(time)),
              'aria-valuetext': [readout, activeSection?.title].filter(Boolean).join(', '),
            })
            .children(
              ready &&
                duration > 0 &&
                bounds.slice(1).map((end, i) => {
                  const from = bounds[i],
                    span = end - from
                  const left = i ? 1.5 : 0,
                    right = end === duration ? 0 : 1.5
                  const width = (t: number) => `${100 * Math.min(1, Math.max(0, (t - from) / span))}%`
                  return h.div
                    .class(
                      'lobe-video__segment',
                      hover && hover.time >= from && hover.time < end ? c.hovered : c.segment,
                    )
                    .attr('data-video-segment', '')
                    .style({
                      left: `calc(${pct(from)}% + ${left}px)`,
                      width: `calc(${pct(span)}% - ${left + right}px)`,
                    })
                    .children(
                      hover &&
                        h.div.class(c.segmentFill, c.segmentHoverFill).style({ width: width(hover.time) }),
                      h.div.class(c.segmentFill, c.segmentPlayedFill).style({ width: width(time) }),
                    )
                }),
              h.div.class('lobe-video__head', c.head).style({ left: `${pct(time)}%` }),
              markers.map(
                (m, i) =>
                  ready &&
                  m.time >= 0 &&
                  m.time <= duration &&
                  h.button
                    .class('lobe-video__marker', c.marker)
                    .attrs({
                      type: 'button',
                      'data-video-action': 'marker',
                      'data-index': String(i),
                      'aria-label': [format(m.time), m.label, m.content].filter(Boolean).join(' '),
                    })
                    .style({ left: `${pct(m.time)}%`, background: color(m) }),
              ),
            ),
          hover &&
            h.div
              .class(c.preview)
              .style({ left: `${hover.x}px` })
              .children(
                options.thumbnails !== false &&
                  h.video
                    .class(c.previewCanvas)
                    .attrs({ src, muted: '', playsinline: '', preload: 'auto' })
                    .style({
                      width: `${Math.min(176, 99 * aspect)}px`,
                      height: `${Math.min(99, 176 / aspect)}px`,
                    })
                    .onMount(Preview({ time: hover.time })),
                h.div
                  .class(c.previewLabel)
                  .children(
                    h.div
                      .class(c.previewTitle)
                      .children(hover.marker?.label ?? sectionAt(sections, hover.time)?.title),
                    h.div.class(c.previewTime).children(format(hover.time)),
                  ),
              ),
        )
      const controls = h.div
        .key('controls')
        .class(
          'lobe-video__controls',
          c.controls,
          c.controlsOverlay,
          !visible && c.controlsHidden,
          names?.controls,
        )
        .attrs({ 'data-video-controls': '', 'data-visible': String(visible) })
        .style(styles?.controls ?? {})
        .children(
          h.div.class(!ready && c.disabled).children(
            timeline,
            h.div.class(c.row).children(
              button('play', paused ? 'Play' : 'Pause', 'K', paused ? play : 'M5 4h4v16H5z M15 4h4v16h-4z'),
              button(
                'mute',
                muted ? 'Unmute' : 'Mute',
                'M',
                'M11 4 5 9H2v6h3l6 5z ' + (muted ? 'm5 5 6 6m0-6-6 6' : 'M15 8q4 4 0 8 M18 5q7 7 0 14'),
              ),
              frameStep && button('prev', 'Previous frame', ',', 'm15 18-6-6 6-6'),
              frameStep && button('next', 'Next frame', '.', 'm9 18 6-6-6-6'),
              h.span.class('lobe-video__time', c.time).children(readout),
              frameStep &&
                h.span.class('lobe-video__frame-number', c.frameNo).children(`Frame ${frameOf(time, fps)}`),
              sections.length > 0 &&
                h.select
                  .class(c.chip)
                  .attrs({ 'aria-label': 'Sections', 'data-video-action': 'section' })
                  .disabled(!ready)
                  .value(String(activeSection?.start ?? ''))
                  .children(
                    !activeSection && h.option.attr('value', '').children('Sections'),
                    sections.map((s) => h.option.attr('value', String(s.start)).children(s.title)),
                  ),
              h.div.class(c.spacer),
              markers.some((m) => m.content !== undefined) &&
                button(
                  'caption',
                  captions ? 'Hide captions' : 'Show captions',
                  'C',
                  'M3 5h18v14H3z M7 10h3m4 0h3M7 14h5m3 0h2',
                  captions,
                ),
              h.select
                .class(rate === 1 ? c.barButton : c.active, c.rateButton)
                .disabled(!ready)
                .attrs({
                  'aria-label': 'Playback speed',
                  title: 'Playback speed (J / L)',
                  'data-video-action': 'rate',
                })
                .value(String(rate))
                .children(
                  [...new Set([...rates, rate])].map((r) =>
                    h.option.attr('value', String(r)).children(`${r}×`),
                  ),
                ),
              button(
                'fullscreen',
                fullscreen ? 'Exit fullscreen' : 'Fullscreen',
                'F',
                fullscreen ? 'M3 8h5V3m8 0v5h5m0 8h-5v5M8 21v-5H3' : 'M8 3H3v5m13-5h5v5m0 8v5h-5M8 21H3v-5',
              ),
            ),
          ),
        )
      return root(h.div)
        .class('lobe-video', c.root, options.className, names?.root)
        .attr('tabindex', '0')
        .style({ ...sizing, ...styles?.root, ...options.style })
        .children(
          h.div
            .class('lobe-video__frame', c.frame, names?.frame)
            .style({
              aspectRatio: capped && !fullscreen ? `${capped} / ${maxHeight}` : String(aspect),
              ...styles?.frame,
            })
            .children(
              h.video
                .class('lobe-video__video', c.video)
                .attrs({
                  playsinline: '',
                  autoplay: options.autoPlay ? '' : undefined,
                  loop: options.loop ? '' : undefined,
                  muted: options.muted ? '' : undefined,
                  poster: options.poster,
                  preload: options.preload ?? 'metadata',
                  src,
                }),
              h.div
                .class('lobe-video__surface', c.surface)
                .attrs({ 'data-video-surface': '', 'data-video-action': 'surface' }),
              options.overlay?.(state),
              captions &&
                activeMarkers.length > 0 &&
                h.div
                  .class('lobe-video__caption', visible ? c.raised : c.caption)
                  .children(
                    activeMarkers.map((m) =>
                      h.div
                        .class(c.captionItem)
                        .children(
                          m.label &&
                            h.div
                              .class(c.captionTitle)
                              .children(h.span.class(c.dot).style({ background: color(m) }), m.label),
                          h.div(m.content),
                        ),
                    ),
                  ),
              ready &&
                paused &&
                time < 0.05 &&
                h.button
                  .class('lobe-video__center-play', c.centerPlay)
                  .attrs({ type: 'button', 'aria-label': 'Play', 'data-video-action': 'play' })
                  .children(icon(play, 24, true)),
              controls,
              status === 'error' &&
                h.div
                  .class('lobe-video__load-error', c.error)
                  .attr('role', 'alert')
                  .children(
                    icon('M12 3 2 21h20z M12 9v5m0 3v.1', 22),
                    h.span('This video could not be loaded'),
                    h.div.class(c.errorActions).children(
                      h.button
                        .class(c.errorButton)
                        .attrs({
                          type: 'button',
                          'data-video-action': 'retry',
                          'aria-disabled': retrying ? 'true' : 'false',
                        })
                        .children(icon('M3 4v6h6 M3 10a9 9 0 1 1 1 7', 14), 'Reload'),
                      h.a
                        .class(c.errorButton)
                        .attrs({ href: src, rel: 'noreferrer', target: '_blank' })
                        .children(icon('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', 14), 'Download'),
                    ),
                  ),
            ),
        )
    },
  })
}

export interface VideoEmbedProps extends Slots<'root' | 'frame' | 'caption'> {
  url: string
  poster?: string
  title?: string
  texts?: { title?: string; unsupported?: string }
}

function sourceOf(url: string) {
  const src = url.trim()
  if (/^https?:\/\//i.test(src)) {
    const yt =
      /(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(src) &&
      /(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([\w-]{11})/.exec(src)?.[1]
    if (yt) return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${yt}` } as const
    const vm = /vimeo\.com\/(?:video\/)?(\d+)/.exec(src)?.[1]
    if (vm) return { kind: 'vimeo', src: `https://player.vimeo.com/video/${vm}?dnt=1` } as const
    if (/\.(?:mp4|m4v|webm|ogv|ogg|mov)(?:[?#]|$)/i.test(src)) return { kind: 'file', src } as const
  }
  return { kind: 'unsupported' } as const
}

export function VideoEmbed<Msg>(
  h: Html.H<Msg>,
  { url, poster, title, texts, style, styles, className, classNames }: VideoEmbedProps,
) {
  const source = sourceOf(url)
  const player = 'lobe-video-embed__player'
  return h.figure
    .class('lobe-video-embed', 'el-video-embed', className, classNames?.root)
    .style({ ...style, ...styles?.root })
    .attr('data-source', source.kind)
    .children(
      h.div
        .class('lobe-video-embed__frame', classNames?.frame)
        .style({ aspectRatio: '16 / 9', ...styles?.frame })
        .children(
          source.kind === 'unsupported'
            ? h.div
                .class('lobe-video-embed__unsupported')
                .children(texts?.unsupported ?? 'Unsupported video URL')
            : source.kind === 'file'
              ? Video(h, { className: player, src: source.src, poster, height: '100%', width: '100%' })
              : h.iframe
                  .class(player)
                  .attrs({
                    allowfullscreen: '',
                    allow: 'accelerometer; encrypted-media; picture-in-picture; fullscreen',
                    loading: 'lazy',
                    referrerpolicy: 'strict-origin-when-cross-origin',
                    title: title ?? texts?.title ?? 'Video',
                    src: source.src,
                  }),
        ),
      title &&
        h.figcaption
          .class('lobe-video-embed__caption', classNames?.caption)
          .style(styles?.caption ?? {})
          .children(title),
    )
}
