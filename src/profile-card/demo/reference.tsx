import { createRoot } from 'react-dom/client'
import ProfileCard from '@lobehub/ui/es/ProfileCard/index'
import type { Sample } from './main'

export function render(cell: Element, { emailAddress, ...sample }: Sample, i: number) {
  createRoot(cell).render(
    <ProfileCard
      {...sample}
      email={emailAddress}
      tagRender={i === 1 ? (tag) => <em>{tag}</em> : undefined}
    />,
  )
}
