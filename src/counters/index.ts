import { Effect, Schema, Stream } from 'effect'
import { Component, Mount } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { classes } from '../../lib/styles/counters'

type Formatter = (value: number) => string
const formatterSchema = Schema.declare<Formatter>((value): value is Formatter => typeof value === 'function')
const rounded: Formatter = (value) => Math.round(value).toLocaleString()

// Keep the host's text node attached while drawing between renders.
function write(node: HTMLElement, text: string) {
  if (node.firstChild) node.firstChild.nodeValue = text
  else node.textContent = text
}

export interface AnimatedNumberProps {
  readonly value: number
  readonly duration?: number
  readonly formatter?: Formatter
}

const Count = Mount.make(
  'AnimatedNumber',
  { args: { value: Schema.Number, duration: Schema.Number, formatter: formatterSchema } },
  (node: HTMLElement, initial, changes) => {
    let current = initial.value
    let target = initial.value
    let duration = initial.duration
    let format = initial.formatter
    let frame = 0
    const draw = () => {
      write(node, format(current))
    }
    return Stream.runForEach(changes, (next) =>
      Effect.sync(() => {
        format = next.formatter
        if (next.value === target && next.duration === duration) return draw()
        cancelAnimationFrame(frame)
        target = next.value
        duration = next.duration
        if (target === current || duration <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
          current = target
          return draw()
        }
        const from = current
        let start: number | undefined
        const tick = (time: number) => {
          start ??= time
          const progress = Math.min(1, (time - start) / duration)
          current = progress < 1 ? from + (target - from) * (1 - (1 - progress) ** 3) : target
          draw()
          if (progress < 1) frame = requestAnimationFrame(tick)
        }
        draw()
        frame = requestAnimationFrame(tick)
      }),
    ).pipe(Effect.ensuring(Effect.sync(() => cancelAnimationFrame(frame))), Effect.as(Component.noop))
  },
)

export function AnimatedNumber<Msg>(
  h: Html.H<Msg>,
  { value, duration = 500, formatter = rounded }: AnimatedNumberProps,
) {
  return h.span.onMount(Count({ value, duration, formatter })).children(formatter(value))
}

export type ElapsedTimeValue = Date | number | string
export type ElapsedTimeFormat = 'short' | 'clock'
export interface ElapsedTimeProps {
  readonly startTime?: ElapsedTimeValue
  readonly endTime?: ElapsedTimeValue
  readonly running?: boolean
  readonly interval?: number
  readonly format?: ElapsedTimeFormat | Formatter
  readonly className?: string
  readonly style?: Html.Style
}

function timestamp(value?: ElapsedTimeValue) {
  if (value == null) return undefined
  const ms = new Date(value).getTime()
  return Number.isFinite(ms) ? ms : undefined
}

const pad = (value: number) => String(value).padStart(2, '0')
function elapsed(ms: number, format: ElapsedTimeFormat | Formatter) {
  if (typeof format === 'function') return format(ms)
  const total = Math.floor(ms / 1000)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor(total / 60) % 60
  const seconds = total % 60
  if (format === 'clock') return `${hours ? `${hours}:` : ''}${pad(minutes)}:${pad(seconds)}`
  if (ms < 1000) return `${ms}ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
  return hours ? `${hours}h ${pad(minutes)}m` : `${minutes}m ${pad(seconds)}s`
}

const Timer = Mount.make(
  'ElapsedTime',
  {
    args: {
      start: Schema.UndefinedOr(Schema.Number),
      final: Schema.UndefinedOr(Schema.Number),
      running: Schema.Boolean,
      interval: Schema.Number,
      format: Schema.Union([Schema.Literals(['short', 'clock']), formatterSchema]),
    },
  },
  (node: HTMLElement, initial, changes) => {
    const mounted = Date.now()
    let now = mounted
    let timer: number | undefined
    let current = initial
    const draw = () => {
      const { start, final, format } = current
      write(node, elapsed(final ?? Math.max(0, now - (start ?? mounted)), format))
    }
    const tick = () => {
      now = Date.now()
      draw()
    }
    return Stream.runForEach(changes, (args) =>
      Effect.sync(() => {
        const previous = current
        current = args
        if (
          args.running === (timer !== undefined) &&
          args.interval === previous.interval &&
          args.start === previous.start
        )
          return draw()
        clearInterval(timer)
        tick()
        timer = args.running ? window.setInterval(tick, Math.max(16, args.interval)) : undefined
      }),
    ).pipe(Effect.ensuring(Effect.sync(() => clearInterval(timer))), Effect.as(Component.noop))
  },
)

export function ElapsedTime<Msg>(h: Html.H<Msg>, options: ElapsedTimeProps = {}) {
  const { format = 'short', interval = format === 'short' ? 100 : 1000 } = options
  const start = timestamp(options.startTime)
  const end = timestamp(options.endTime)
  const final = start !== undefined && end !== undefined ? Math.max(0, end - start) : undefined
  const running = options.running !== false && final === undefined
  return h.span
    .class('lobe-elapsed-time', classes.elapsed, options.className)
    .style(options.style ?? {})
    .attr('data-running', running ? '' : undefined)
    .onMount(Timer({ start, final, running, interval, format }))
    .children(elapsed(final ?? 0, format))
}
