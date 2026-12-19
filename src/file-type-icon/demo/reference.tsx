import { createRoot } from 'react-dom/client'
import { Check } from 'lucide-react'
import FileTypeIcon from '@lobehub/ui/es/FileTypeIcon/index'
import type { ComponentProps } from 'react'

export function render(
  cell: Element,
  samples: readonly ComponentProps<typeof FileTypeIcon>[],
  overlay: boolean,
) {
  createRoot(cell).render(
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
      {samples.map((sample, i) => (
        <FileTypeIcon key={i} {...sample} icon={overlay ? <Check size="1em" color="white" /> : undefined} />
      ))}
    </div>,
  )
}
