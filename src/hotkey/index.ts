import { Html } from 'effect/ui/html'
import { classes } from '../../lib/styles/hotkey'
import { Icon } from '../actions/index'

export interface HotkeyProps {
  /** Lobe key tokens joined with +, e.g. mod+shift+k or ctrl++. */
  readonly keys: string
  readonly isApple?: boolean
  readonly compact?: boolean
  readonly inverseTheme?: boolean
  readonly variant?: 'filled' | 'outlined' | 'borderless'
  readonly label?: string
  readonly className?: string
  readonly style?: string
  readonly classNames?: { readonly kbdClassName?: string }
  readonly styles?: { readonly kbdStyle?: string }
}

const modifiers = ['ctrl', 'control', 'commandorcontrol', 'meta', 'mod', 'alt', 'shift']
const punctuation = new Map(
  Object.entries({
    comma: ',',
    period: '.',
    slash: '?',
    semicolon: ';',
    quote: "'",
    backquote: '`',
    backslash: '\\',
    bracketleft: '[',
    bracketright: ']',
    minus: '-',
    equal: '+',
  }),
)

/** Displays a shortcut without installing a keyboard handler or taking focus. */
export function Hotkey<Msg>(h: Html.H<Msg>, options: HotkeyProps) {
  const { variant = 'filled', compact, inverseTheme } = options
  const apple =
    options.isApple ??
    (typeof window !== 'undefined' && /mac|iphone|ipod|ipad|ios/i.test(window.navigator.userAgent))
  const keys = options.keys
    .replaceAll('++', '+equal')
    .split('+')
    .sort((a, b) => {
      const left = modifiers.indexOf(a.toLowerCase())
      const right = modifiers.indexOf(b.toLowerCase())
      return left < 0 || right < 0 ? 0 : left - right
    })
  const glyph = (name: keyof typeof classes.icons, size?: 'mouse' | 'shift' | 'modifier') => ({
    name,
    content: Icon(h, {
      icon: classes.icons[name],
      className: size && `el-hotkey-${size}`,
      size: size === 'mouse' || size === 'shift' ? { strokeWidth: 1.75 } : undefined,
    }),
  })
  const caps = keys.map((key) => {
    switch (key) {
      case 'commandorcontrol':
      case 'mod':
        return apple ? glyph('Command', 'modifier') : { name: 'Ctrl', content: 'Ctrl' }
      case 'meta':
        return apple ? glyph('Command', 'modifier') : glyph('Meta')
      case 'control':
      case 'ctrl':
        return apple ? glyph('Control') : { name: 'Ctrl', content: 'Ctrl' }
      case 'alt':
        if (apple) return glyph('Option', 'modifier')
        break
      case 'shift':
        if (apple) return glyph('Shift', 'shift')
        break
      case 'backspace':
        if (apple) return glyph('Backspace')
        break
      case 'enter':
        if (apple) return glyph('Enter')
        break
      case 'tab':
        if (apple) return glyph('Tab')
        break
      case 'left':
        return glyph('Left')
      case 'right':
        return glyph('Right')
      case 'up':
        return glyph('Up')
      case 'down':
        return glyph('Down')
      case 'space':
        return glyph('Space')
      case 'left-click':
        return glyph('Left Click', 'mouse')
      case 'right-click':
        return glyph('Right Click', 'mouse')
      case 'middle-click':
        return glyph('Middle Click', 'mouse')
      case 'left-double-click':
        return glyph('Left Double Click', 'mouse')
      case 'right-double-click':
        return glyph('Right Double Click', 'mouse')
    }
    const content =
      punctuation.get(key) ??
      key
        .replaceAll(/([A-Z])/g, ' $1')
        .replace(/^./, (s) => s.toUpperCase())
        .trim()
    return { name: content === '+' ? 'Plus' : content, content }
  })
  const kbd = h.kbd
    .class(Html.classNames('lobe-hotkey__kbd', classes[variant], options.classNames?.kbdClassName))
    .attrs({ 'aria-hidden': 'true', style: options.styles?.kbdStyle })
  return h.div
    .class(Html.classNames('lobe-hotkey', options.className))
    .attrs({
      role: 'img',
      'aria-label': options.label ?? caps.map((cap) => cap.name).join(' + '),
      'data-variant': variant,
      'data-compact': compact ? '' : undefined,
      'data-inverse-theme': inverseTheme ? '' : undefined,
      style: options.style,
    })
    .children(
      ...(compact || variant === 'borderless'
        ? [kbd.children(...caps.map((cap) => h.div.children(cap.content)))]
        : caps.map((cap) => kbd.children(cap.content))),
    )
}
