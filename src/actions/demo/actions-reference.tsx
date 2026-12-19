import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { Bell, Check, Pencil, Search, Trash2 } from 'lucide-react'
import ActionIcon from '@lobehub/ui/es/ActionIcon/index'
import DropdownMenu from '@lobehub/ui/es/DropdownMenu/index'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Icon from '@lobehub/ui/es/Icon/index'
import Popover from '@lobehub/ui/es/Popover/index'
import Button from '@lobehub/ui/es/Button/index'

const samples = {
  Icon: () => (
    <div className="icon-demo">
      <Icon icon={Search} />
      <Icon icon={Check} size={16} />
      <Icon icon={Bell} size="small" />
      <Icon icon={Bell} size="middle" />
      <Icon icon={Bell} size="large" />
      <Icon icon={Trash2} size={20} aria-label="Delete" />
    </div>
  ),
  Popover() {
    const [open, setOpen] = useState(false)
    const [unread, setUnread] = useState(2)
    return (
      <Popover
        trigger="click"
        placement="bottomLeft"
        open={open}
        onOpenChange={setOpen}
        styles={{
          content: { width: 280, maxWidth: 'calc(100vw - 32px)', padding: 8 },
        }}
        content={
          <div>
            <div className="popover-demo-head">
              <strong>提醒</strong>
              {unread > 0 && (
                <Button type="text" size="small" onClick={() => setUnread(0)}>
                  全部标为已读
                </Button>
              )}
            </div>
            <p className="popover-demo-body">{unread ? `${unread} 条未读提醒` : '没有未读提醒'}</p>
          </div>
        }
      >
        <ActionIcon icon={Bell} aria-label={unread ? `提醒，${unread} 条未读` : '提醒'} />
      </Popover>
    )
  },
  ActionIcon() {
    const [value, setValue] = useState('Aa')
    return (
      <div className="icon-demo">
        <ActionIcon icon={Check} size="small" aria-label="重置" onClick={() => setValue('Aa')} />
        <DropdownMenu
          items={['Aa', 'AA'].map((label) => ({
            key: label,
            label,
            onClick: () => setValue(label),
          }))}
        >
          <ActionIcon icon={Pencil} aria-label="大小写" />
        </DropdownMenu>
        <ActionIcon icon={Trash2} size="large" aria-label="删除" disabled />
        <output>{value}</output>
      </div>
    )
  },
}

export function render(names: readonly (keyof typeof samples)[]) {
  for (const name of names) {
    const Sample = samples[name]
    createRoot(document.querySelector(`#${name} .reference`)!).render(
      <MotionProvider motion={motion}>
        <Sample />
      </MotionProvider>,
    )
  }
}
