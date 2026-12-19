import FollowUp from '@lobehub/ui/es/FollowUp/FollowUp'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Sample } from './main'

function Demo({ title, items, rich }: Sample) {
  const [log, set] = useState('')
  return (
    <div>
      <FollowUp
        title={title}
        items={rich ? [...items, { label: <strong>Details</strong> }] : items}
        onFollowUp={(message, item, index) => set(`${index} · ${item.key ?? '–'} · ${message}`)}
      />
      <FollowUp title="Empty" items={[]} />
      <output>{log}</output>
    </div>
  )
}

export function render(samples: Sample[]) {
  samples.forEach((sample, i) =>
    createRoot(document.querySelectorAll('.reference')[i]).render(<Demo {...sample} />),
  )
}
