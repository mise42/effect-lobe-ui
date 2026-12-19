import { createRoot } from 'react-dom/client'
import DiffStat from '@lobehub/ui/es/DiffStat/index'
import { samples } from './samples'

for (const [name, props] of Object.entries(samples)) {
  createRoot(document.querySelector(`#${name} .reference`)!).render(<DiffStat {...props} />)
}
