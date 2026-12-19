import type { View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Center } from '../layout/index'

// Shapes from @lobehub/ui 6.31 FileTypeIcon/components (LICENSE.lobe-ui).
const filePath = 'M6 2a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6H6z'
const folderPath =
  'M10.46 5.076l-.92-.752A1.446 1.446 0 008.626 4H3.429c-.38 0-.743.147-1.01.41A1.386 1.386 0 002 5.4v13.2c0 .371.15.727.418.99.268.262.632.41 1.01.41h17.143c.38 0 .743-.148 1.01-.41.268-.263.419-.619.419-.99V6.8c0-.371-.15-.727-.418-.99a1.444 1.444 0 00-1.01-.41h-9.198c-.334 0-.657-.115-.914-.324z'
const outline = { stroke: 'var(--lobe-color-fill-secondary)', 'stroke-width': '0.5' }

/** Pass the extension itself, not a filename. Unknown extensions use the same shape and lettering. */
export function FileTypeIcon<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly filetype?: string
    readonly type?: 'file' | 'folder'
    readonly variant?: 'color' | 'mono'
    readonly size?: number
    readonly color?: string
    readonly icon?: View.Input<Msg, never>
    readonly label?: string
    readonly className?: string
    readonly style?: Html.Style
  } = {},
) {
  const { filetype, size = 48, icon, label, className, style } = options
  const folder = options.type === 'folder'
  const mono = options.variant === 'mono'
  const fill = mono
    ? 'light-dark(var(--lobe-color-bg-container), var(--lobe-color-fill))'
    : options.color || 'var(--lobe-geekblue)'
  // Only folders replace their entire caption when an overlay is present.
  const caption = folder ? (icon ? undefined : filetype) : filetype?.slice(0, 4)
  const root = {
    class: Html.classNames('lobe-file-type-icon', className),
    role: label ? 'img' : undefined,
    'aria-label': label,
    'aria-hidden': label ? undefined : 'true',
  } as const
  const shape = h.svg
    .attrs({
      ...(icon ? { class: 'lobe-file-type-icon__shape', 'aria-hidden': 'true' } : root),
      width: String(size),
      height: String(size),
      viewBox: '0 0 24 24',
    })
    .style(icon ? {} : (style ?? {}))
    .children(
      folder ? h.path.attrs({ d: folderPath, fill, ...outline }) : h.path.attrs({ d: filePath, fill }),
      !folder &&
        h.path.attrs({
          d: 'M14 2l6 6h-4a2 2 0 01-2-2V2z',
          fill: mono ? 'var(--lobe-color-fill)' : '#fff',
          'fill-opacity': '.5',
        }),
      caption &&
        h.svgText
          .attrs({
            fill: mono ? 'var(--lobe-color-text-secondary)' : '#fff',
            'font-size': caption.length > 3 ? '4.8' : '6',
            'font-weight': 'bold',
            'text-anchor': 'middle',
            x: '50%',
            y: '70%',
          })
          .children(caption.toUpperCase()),
      !folder && h.path.attrs({ d: filePath, fill: 'transparent', ...outline }),
    )
  if (!icon) return shape
  return Center(h.div.attrs(root), { flex: 'none', width: size, height: size, style }).children(
    h.div
      .class('lobe-file-type-icon__icon')
      .style({ fontSize: `${size / 2.4}px`, top: folder ? '16%' : '20%' })
      .children(icon),
    shape,
  )
}
