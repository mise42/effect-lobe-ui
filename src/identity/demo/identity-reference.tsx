import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Avatar from '@lobehub/ui/es/Avatar/index'
import GroupAvatar from '@lobehub/ui/es/GroupAvatar/index'
import Badge from '@lobehub/ui/es/Badge/index'
import Button from '@lobehub/ui/es/Button/index'
import { badgeStatuses, brokenPhoto, tiles, photo } from './identity-data'

// Same samples as ./identity-samples.ts, rendered by Lobe UI 6.31 for the comparison.
// Lobe's default fallback is a generated pattern; the samples pick initials, the native default.
const line = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 } as const
const named = (names: string[]) => names.map((avatar) => ({ avatar, fallbackVariant: 'initials' as const }))

function Live() {
  const [broken, setBroken] = useState(false)
  const [count, setCount] = useState(98)
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
      <Badge count={count}>
        <Avatar avatar={broken ? brokenPhoto : photo} title="蓝星云" size={40} fallbackVariant="initials" />
      </Badge>
      <Button onClick={() => setBroken(!broken)}>{broken ? '恢复图片' : '图片失效'}</Button>
      <Button onClick={() => setCount(count + 1)}>+1</Button>
      <Button onClick={() => setCount(0)}>清零</Button>
    </div>
  )
}

const samples = {
  AvatarImage: () => (
    <div style={line}>
      <Avatar avatar={photo} title="蓝星云" size={40} />
      <Avatar avatar={brokenPhoto} title="蓝星云" size={40} fallbackVariant="initials" />
      <Avatar avatar={brokenPhoto} title="Arctic Sky" size={40} shape="circle" fallbackVariant="initials" />
      <Avatar avatar={brokenPhoto} title="Arctic Sky" size={40} fallbackVariant="text" />
      <Avatar avatar={photo} title="蓝星云" size={40} shape="circle" bordered />
    </div>
  ),
  AvatarText: () => (
    <div style={line}>
      <Avatar avatar="星空" fallbackVariant="initials" />
      <Avatar avatar="Lunar Lake" shape="circle" fallbackVariant="initials" />
      <Avatar avatar="ab" fallbackVariant="text" size={32} />
      <Avatar avatar="银河" background="#3956eb" fallbackVariant="initials" size={32} />
      <Avatar avatar="彗星" size={24} shape="circle" fallbackVariant="initials" />
      <Avatar avatar="Twin Hills" size={20} fallbackVariant="initials" />
      <Avatar avatar="轨道" variant="outlined" fallbackVariant="text" size={40} shadow />
    </div>
  ),
  GroupAvatar: () => (
    <div style={line}>
      <GroupAvatar avatars={named(tiles.slice(0, 1))} size={48} />
      <GroupAvatar avatars={named(tiles.slice(0, 3))} size={48} />
      <GroupAvatar avatars={[{ avatar: photo, title: '蓝星云' }, ...named(tiles.slice(1, 7))]} size={48} />
      <GroupAvatar avatars={named(tiles.slice(0, 5))} size={48} grid="auto" />
      <GroupAvatar avatars={named(tiles)} size={48} grid={3} />
      <GroupAvatar avatars={named(tiles.slice(0, 4))} size={48} cornerShape="circle" avatarShape="circle" />
      <GroupAvatar avatars={named(tiles.slice(0, 4))} size={32} cornerShape="squircle" />
    </div>
  ),
  Badge: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24 }}>
      <Badge count={5}>
        <Avatar avatar="蓝星云" size={40} fallbackVariant="initials" />
      </Badge>
      <Badge count={120}>
        <Avatar avatar="Arctic Sky" size={40} fallbackVariant="initials" />
      </Badge>
      <Badge count={12} overflowCount={10} size="small">
        <Avatar avatar="流星" size={40} fallbackVariant="initials" />
      </Badge>
      <Badge count={0}>
        <Avatar avatar="月光" size={40} fallbackVariant="initials" />
      </Badge>
      <Badge count={0} showZero>
        <Avatar avatar="Cosmic Jet" size={40} fallbackVariant="initials" />
      </Badge>
      <Badge dot>
        <Avatar avatar="彗星" size={40} shape="circle" fallbackVariant="initials" />
      </Badge>
      <Badge count={8} />
      <Badge count={1000} overflowCount={999} color="var(--lobe-color-info)" />
      <Badge count={3} size="small" offset={[-4, 4]}>
        <Avatar avatar="极光" size={40} fallbackVariant="initials" />
      </Badge>
    </div>
  ),
  BadgeStatus: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20 }}>
      {badgeStatuses.map(([status, text]) => (
        <Badge key={status} status={status} text={text} />
      ))}
      <Badge status="processing" />
      <Badge color="#eb2f96" text="自定义颜色" />
    </div>
  ),
  Live,
}

export function render() {
  for (const [name, Sample] of Object.entries(samples)) {
    createRoot(document.querySelector(`#${name} .reference`)!).render(
      <MotionProvider motion={motion}>
        <Sample />
      </MotionProvider>,
    )
  }
}
