import { createRoot } from 'react-dom/client'
import Agenda from '@lobehub/ui/es/Agenda/index'
import type { Sample } from './main'

export function render(samples: Sample[]) {
  document
    .querySelectorAll('.reference')
    .forEach((cell, i) => createRoot(cell).render(<Agenda {...samples[i]} />))
}
