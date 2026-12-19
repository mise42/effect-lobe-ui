import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { Pencil, Search, Trash } from 'lucide-react'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import ButtonGroup from '@lobehub/ui/es/ButtonGroup/index'
import ActionIconGroup from '@lobehub/ui/es/ActionIconGroup/index'

function Sample({ actions }: { actions: boolean }) {
  const [log, setLog] = useState({ value: '', count: 0 })
  const pick = (value: string) => setLog((prev) => ({ value, count: prev.count + 1 }))
  const items = [
    { key: 'edit', icon: Pencil, label: 'Edit' },
    { key: 'search', icon: Search, label: 'Search', disabled: true },
    { key: 'delete', icon: Trash, label: 'Delete', danger: true },
  ]
  return (
    <div className="button-demo" style={{ alignItems: 'center' }}>
      {actions ? (
        <>
          <ActionIconGroup
            items={items}
            menu={[{ key: 'save', label: 'Save' }]}
            onActionClick={({ key }) => pick(key)}
          />
          <ActionIconGroup items={items} variant="outlined" horizontal={false} disabled />
        </>
      ) : (
        <ButtonGroup
          label="View"
          defaultValue="Day"
          options={['Day', { value: 'Week', disabled: true }, { value: 'month', label: 'Month' }]}
          onChange={pick}
        />
      )}
      <output>{log.count ? `${log.value} (${log.count})` : ''}</output>
    </div>
  )
}
for (const name of ['ButtonGroup', 'ActionIconGroup']) {
  createRoot(document.querySelector(`#${name} .reference`)!).render(
    <MotionProvider motion={motion}>
      <Sample actions={name === 'ActionIconGroup'} />
    </MotionProvider>,
  )
}
