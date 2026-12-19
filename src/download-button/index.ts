import { Effect, Stream } from 'effect'
import { Mount } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { ActionIcon, type IconNode } from '../actions/index'

// Lucide Download, as used by Lobe UI 6.31.
const download: IconNode = [
  ['path', { d: 'M12 15V3' }],
  ['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }],
  ['path', { d: 'm7 10 5 5 5-5' }],
]

const SaveDownload = Mount.makeStream('SaveDownload', {}, (button: HTMLButtonElement) =>
  Stream.fromEventListener(button, 'click').pipe(
    Stream.tap(() =>
      Effect.sync(() => {
        // Read the current render, even when the host reuses the same button.
        const { blobUrl, fileName } = button.dataset
        if (button.disabled || !blobUrl) return
        const link = button.ownerDocument.createElement('a')
        link.href = blobUrl
        if (!['blob:', 'data:', 'http:', 'https:'].includes(link.protocol)) return
        link.download = fileName!
        link.click()
      }),
    ),
    Stream.drain,
  ),
)

/** Saves an existing URL without fetching or converting it. The caller owns the object URL. */
export function DownloadButton<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly blobUrl?: string
    readonly fileName?: string
    readonly fileType?: string
    readonly disabled?: boolean
    readonly size?: 'small' | 'middle' | 'large'
    readonly title?: string
    readonly label?: string
  } = {},
) {
  const { fileName = 'download', fileType = 'svg', title = `Download ${fileType.toUpperCase()}` } = options
  return ActionIcon(h, {
    icon: download,
    size: options.size,
    title,
    label: options.label ?? title,
    disabled: options.disabled || !options.blobUrl,
  })
    .attrs({
      'data-blob-url': options.blobUrl,
      'data-file-name': `${fileName.replace(/\.[^./]+$/, '')}.${fileType}`,
    })
    .onMount(SaveDownload())
}
