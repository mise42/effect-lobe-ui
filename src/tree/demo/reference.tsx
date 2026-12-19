import { createRoot } from 'react-dom/client'
import Tree from '@lobehub/ui/es/Tree/index'
import { sample } from './data'

for (const section of document.querySelectorAll('section')) {
  createRoot(section.querySelector('.reference')!).render(<Tree {...sample(section.id)} />)
}
