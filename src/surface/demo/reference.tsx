import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import Surface from '@lobehub/ui/es/dashboard/Surface/Surface'
import type { RowName } from './main'

function Sample({ name }: { name: RowName }) {
  const [busy, setBusy] = useState(false)
  switch (name) {
    case 'linked':
      return (
        <Surface title="Overview" href="#overview" description="Last seven days">
          Summary
        </Surface>
      )
    case 'refresh':
      return (
        <Surface
          title="Activity"
          href="#activity"
          loading={busy}
          extra={<button onClick={() => setBusy(!busy)}>{busy ? 'Finish' : 'Refresh'}</button>}
        >
          <input aria-label="Note" placeholder="Keep a note" />
        </Surface>
      )
    case 'nested':
      return (
        <Surface padded>
          <Surface>Inner frame</Surface>
        </Surface>
      )
    case 'bleed':
      return (
        <Surface
          title="Trend"
          padded
          bleed
          chart={<div style={{ background: 'var(--lobe-color-fill-secondary)' }}>Chart</div>}
        >
          Values
        </Surface>
      )
    case 'initial':
      return <Surface loading />
  }
}

export function render(names: RowName[]) {
  for (const name of names)
    createRoot(document.querySelector(`#${name} .reference`)!).render(<Sample name={name} />)
}
