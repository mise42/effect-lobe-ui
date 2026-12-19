import Citation from '@lobehub/ui/es/Citation/Citation'
import { createRoot } from 'react-dom/client'
import type { Sample } from './main'

export function render(samples: Sample[]) {
  samples.forEach(({ text, props }, i) => {
    createRoot(document.querySelectorAll('.reference')[i]).render(
      <div>
        {text}
        <Citation {...props} />
      </div>,
    )
  })
}
