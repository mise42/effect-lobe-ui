import { Effect, Stream } from 'effect'
import { Mount, type View } from 'effect/ui'
import type { Html } from 'effect/ui/html'

type Child<Msg> = View.Content<Msg> | string | false | null | undefined

export interface AvatarOptions {
  /** An image URL (starting with `/`, `http` or `data:`), or the text to show, such as a name. */
  readonly avatar?: string
  /** The person's name: the fallback text for an image, and the image's alt text. */
  readonly title?: string
  readonly alt?: string
  /** Width and height in pixels. */
  readonly size?: number
  readonly shape?: 'square' | 'circle'
  /** Fill color; the text turns black or white to stay readable. */
  readonly background?: string
  /**
   * What shows without an image, or after it fails to load. `initials`, the first letters of the
   * first and last word on a palette tint picked by the name; `text`, the first two characters.
   * Lobe's generated `boring-avatars` patterns are not ported.
   */
  readonly fallback?: 'initials' | 'text'
  readonly variant?: 'borderless' | 'filled' | 'outlined'
  /** Outer ring, in `borderedColor` or the tertiary text color. */
  readonly bordered?: boolean
  readonly borderedColor?: string
  readonly shadow?: boolean
}

// Lobe 6.31 es/Avatar/utils.mjs
const isImage = (avatar: string | undefined): avatar is string =>
  !!avatar && ['/', 'http', 'data:'].some((prefix) => avatar.startsWith(prefix))
const palettes = [
  'red',
  'volcano',
  'orange',
  'gold',
  'lime',
  'green',
  'cyan',
  'blue',
  'geekblue',
  'purple',
  'magenta',
]
const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts.at(-1)![0] : '')).toUpperCase() || '?'
}
const tint = (name: string) => {
  let hue = 0
  for (let i = 0; i < name.length; i++) hue = (hue * 31 + name.charCodeAt(i)) % 360
  return palettes[hue % palettes.length]
}

// Marks the avatar while its image fails to load, so the CSS shows the fallback instead. The flag
// follows `load` and `error`, so swapping `src` back to a working image restores it.
const AvatarImage = Mount.makeStream('AvatarImage', {}, (node: HTMLElement) =>
  Stream.callback<never>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const mark = (failed: boolean) => node.toggleAttribute('data-image-failed', failed)
        const onLoad = () => mark(false)
        const onError = () => mark(true)
        node.addEventListener('load', onLoad, true)
        node.addEventListener('error', onError, true)
        // The image may have failed before the listeners were attached.
        const img = node.querySelector('img')
        if (img?.complete) mark(img.naturalWidth === 0)
        return () => {
          node.removeEventListener('load', onLoad, true)
          node.removeEventListener('error', onError, true)
        }
      }),
      (stop) => Effect.sync(stop),
    ),
  ),
)

/**
 * Lobe `Avatar`: an image, or text on a fill. When the image fails to load, the avatar shows the
 * fallback text for `title` and names it for assistive technology.
 */
export function Avatar<Msg>(h: Html.H<Msg>, options: AvatarOptions) {
  const { avatar, title, alt, background, bordered } = options
  const size = options.size ?? 48
  const shape = options.shape ?? 'square'
  const fallback = options.fallback ?? 'initials'
  const image = isImage(avatar)
  const text = image ? title : avatar
  const name = text || title || alt || ''
  const label = alt || title || text || 'avatar'
  const palette = fallback === 'initials' && !background ? tint(name) : undefined
  const root = h.div
    .class('lobe-identity-avatar')
    .attrs({
      'data-shape': shape,
      'data-variant': options.variant ?? 'borderless',
      'data-fallback': fallback,
      'data-image': image ? '' : undefined,
      'data-background': background ? '' : undefined,
      'data-tint': palette,
      'data-shadow': options.shadow ? '' : undefined,
    })
    .style({
      width: `${size}px`,
      height: `${size}px`,
      fontSize: `${size / 2}px`,
      borderRadius: shape === 'circle' ? undefined : size < 24 ? '33%' : `${Math.max(size / 6, 2)}px`,
      '--lobe-identity-avatar-bg': background,
      '--lobe-identity-avatar-tint-fill': palette && `var(--lobe-${palette}-3)`,
      '--lobe-identity-avatar-tint-text': palette && `var(--lobe-${palette}-11)`,
      boxShadow: bordered
        ? `var(--lobe-color-bg-layout) 0 0 0 2px, ${options.borderedColor || 'var(--lobe-color-text-tertiary)'} 0 0 0 4px`
        : undefined,
    })
  const content = h.span
    .class('lobe-identity-avatar-content')
    .attrs({ role: 'img', 'aria-label': label })
    .children(fallback === 'initials' ? initials(name) : (text || title || '').toUpperCase().slice(0, 2))
  if (!image) return root.children(content)
  return root.onMount(AvatarImage()).children(
    h.img.class('lobe-identity-avatar-img').attrs({
      src: avatar,
      alt: label,
      width: `${size}`,
      height: `${size}`,
      loading: 'lazy',
      draggable: 'false',
    }),
    content,
  )
}

// Lobe 6.31 es/utils/smoothCorners.mjs: base64 SVG masks for the outline of a GroupAvatar.
const svgMask = (shape: string) =>
  `url('data:image/svg+xml;base64,${btoa(`<svg width="100" height="100" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${shape}</svg>`)}')`
const superellipse = (n: number) => {
  const points: Array<string> = []
  for (let i = 0; i <= 360; i += 2) {
    const angle = (i * Math.PI) / 180
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const x = 50 * Math.sign(cos) * Math.pow(Math.abs(cos), 2 / n)
    const y = 50 * Math.sign(sin) * Math.pow(Math.abs(sin), 2 / n)
    points.push(`${50 + x},${50 + y}`)
  }
  return svgMask(`<path d="M${points[0]}L${points.slice(1).join('L')}Z" fill="white"/>`)
}
const masks = {
  circle: () => svgMask('<circle cx="50" cy="50" r="50" fill="white"/>'),
  ios: () => superellipse(5),
  sharp: () => superellipse(6),
  smooth: () => superellipse(3),
  square: () => svgMask('<rect x="0" y="0" width="100" height="100" rx="15" ry="15" fill="white"/>'),
  squircle: () => superellipse(4),
}

export interface GroupAvatarOptions {
  /** Members in order. Only the first grid × grid show; the rest fold away. */
  readonly avatars: ReadonlyArray<string | Omit<AvatarOptions, 'size' | 'shape'>>
  /** Outer width and height in pixels. */
  readonly size?: number
  /** Columns and rows; `auto` uses 3 above four members. */
  readonly grid?: 2 | 3 | 'auto'
  readonly cornerShape?: keyof typeof masks
  readonly avatarShape?: 'square' | 'circle'
  /** Accessible name of the whole group. Defaults to every member's name, folded ones included. */
  readonly label?: string
}

/** Lobe `GroupAvatar`: up to four or nine member avatars tiled in one square or round tile. */
export function GroupAvatar<Msg>(h: Html.H<Msg>, options: GroupAvatarOptions) {
  const { avatars } = options
  const size = options.size ?? 32
  const cornerShape = options.cornerShape ?? 'square'
  const grid = options.grid ?? 2
  const columns = grid === 'auto' ? (avatars.length > 4 ? 3 : 2) : grid
  const circle = cornerShape === 'circle'
  const avatarSize = Math.floor((size / columns) * (circle ? 0.65 : 0.75))
  const gap = Math.floor((size - avatarSize * columns) / (circle ? 6 : 4))
  const width = avatarSize * columns + gap
  const items = avatars.map((item) => (typeof item === 'string' ? { avatar: item } : item))
  const shown = items.slice(0, columns * columns)
  const names = items.map((item) => item.alt || item.title || (isImage(item.avatar) ? '' : item.avatar))
  return h.div
    .class('lobe-identity-group')
    .attrs({
      role: 'img',
      'aria-label': options.label ?? names.filter(Boolean).join(', '),
      'data-corner-shape': cornerShape,
      'data-count': String(avatars.length),
      'data-hidden-count': String(avatars.length - shown.length),
    })
    .style({ width: `${size}px`, height: `${size}px`, '--lobe-group-avatar-mask': masks[cornerShape]() })
    .children(
      h.div
        .class('lobe-identity-group-grid')
        .style({
          width: `${width}px`,
          gap: `${gap}px`,
          gridTemplateColumns: `repeat(${columns}, calc((100% - ${gap * (columns - 1)}px) / ${columns}))`,
        })
        .children(
          ...shown.map((item, index) =>
            Avatar(h, {
              ...item,
              shape: options.avatarShape ?? 'square',
              size: shown.length === 1 ? size * 0.8 : avatarSize,
            }).key(String(index)),
          ),
        ),
    )
}

export type BadgeStatus = 'success' | 'processing' | 'default' | 'error' | 'warning'

export interface BadgeOptions {
  /** A number folds to `overflowCount+` above `overflowCount`; zero hides unless `showZero`. */
  readonly count?: number | string
  readonly overflowCount?: number
  readonly showZero?: boolean
  /** A small dot instead of the count. */
  readonly dot?: boolean
  readonly size?: 'default' | 'small'
  /** Fill of the count or dot, or the color of the status dot. */
  readonly color?: string
  /** Moves the count by [x, y] pixels from the child's top end corner. */
  readonly offset?: readonly [number, number]
  /** Without a child, a status dot with optional text. */
  readonly status?: BadgeStatus
  readonly text?: string
}

/** Lobe `Badge`: a count or dot on a child, a standalone count, or a status dot with text. */
export function Badge<Msg>(h: Html.H<Msg>, options: BadgeOptions, child?: Child<Msg>) {
  const { count, dot = false, color, offset, status } = options
  const size = options.size ?? 'default'
  const overflowCount = options.overflowCount ?? 99
  if (child == null && (status !== undefined || options.text !== undefined))
    return h.span
      .class('lobe-identity-badge-status')
      .attr('data-status', status ?? 'default')
      .children(
        h.span
          .class('lobe-identity-badge-dot')
          .style(color === undefined ? {} : { '--lobe-identity-badge-color': color }),
        options.text && h.span.class('lobe-identity-badge-text').children(options.text),
      )

  let content: string | undefined
  let pill = dot
  if (!dot && typeof count === 'number') {
    if (count !== 0 || options.showZero) {
      pill = true
      content = count > overflowCount ? `${overflowCount}+` : String(count)
    }
  } else if (!dot && count != null) {
    pill = true
    content = String(count)
  }
  const countPill = (standalone: boolean) =>
    h.span
      .class('lobe-identity-badge-count')
      .attrs({
        'data-size': size,
        'data-dot': dot ? '' : undefined,
        'data-standalone': standalone ? '' : undefined,
      })
      .style({
        background: color,
        transform: offset ? `translate(${offset[0]}px, ${offset[1]}px)` : undefined,
      })
      .children(dot ? null : content)

  if (child == null) return pill ? countPill(true) : null
  return h.span.class('lobe-identity-badge').children(child, pill && countPill(false))
}
