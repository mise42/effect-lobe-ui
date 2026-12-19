import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { Pencil, Trash } from 'lucide-react'
import { motion } from 'motion/react'
import ConfigProvider from '@lobehub/ui/es/ConfigProvider/index'
import { ContextMenuHost, ContextMenuTrigger, type ContextMenuItem } from '@lobehub/ui/es/ContextMenu/index'

function Sample() {
  const [log, setLog] = useState({ value: '', count: 0 })
  const pick = (value: string) => setLog((prev) => ({ value, count: prev.count + 1 }))
  const items: ContextMenuItem[] = [
    { key: 'edit', label: 'Edit', icon: Pencil, extra: 'E', onClick: () => pick('edit') },
    { key: 'copy', label: 'Copy', disabled: true },
    {
      type: 'group',
      key: 'view',
      label: 'View',
      children: [
        {
          type: 'checkbox',
          key: 'grid',
          label: 'Show grid',
          defaultChecked: true,
          onCheckedChange: () => pick('grid'),
        },
        { type: 'switch', key: 'snap', label: 'Snap', onCheckedChange: () => pick('snap') },
      ],
    },
    { type: 'divider' },
    { key: 'delete', label: 'Delete', danger: true, icon: Trash, onClick: () => pick('delete') },
  ]
  return (
    <div className="areas">
      <ContextMenuHost />
      {['Canvas', 'Layer'].map((name) => (
        <ContextMenuTrigger key={name} items={items} header={name} footer="Esc to close">
          <div className="area" tabIndex={0}>
            {name}
          </div>
        </ContextMenuTrigger>
      ))}
      <div className="area" aria-disabled="true">
        Disabled
      </div>
      <output>{log.count ? `${log.value} (${log.count})` : ''}</output>
    </div>
  )
}
createRoot(document.querySelector('.reference')!).render(
  <ConfigProvider motion={motion} enableCustomFonts={false}>
    <Sample />
  </ConfigProvider>,
)
