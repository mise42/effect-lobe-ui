// Same samples as ./identity-reference.tsx, rendered by the native Effect components.
import { Effect, Fiber, Layer, Schema } from 'effect'
import { UiSchema, View } from 'effect/ui'
import { BrowserHost, Html } from 'effect/ui/html'
import { Avatar, Badge, Button, GroupAvatar } from 'effect-lobe-ui'
import { badgeStatuses, brokenPhoto, tiles, photo } from './identity-data'

const line = 'display: flex; flex-wrap: wrap; align-items: center; gap: 16px'

const staticDemo = (name: string, view: (h: Html.H<never>) => View.Content<never>) =>
  Html.component({ name, model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: () => ({}),
    view,
  })

export const AvatarImageDemo = staticDemo('AvatarImageDemo', (h) =>
  h.div
    .attr('style', line)
    .children(
      Avatar(h, { avatar: photo, title: '蓝星云', size: 40 }),
      Avatar(h, { avatar: brokenPhoto, title: '蓝星云', size: 40 }),
      Avatar(h, { avatar: brokenPhoto, title: 'Arctic Sky', size: 40, shape: 'circle' }),
      Avatar(h, { avatar: brokenPhoto, title: 'Arctic Sky', size: 40, fallback: 'text' }),
      Avatar(h, { avatar: photo, title: '蓝星云', size: 40, shape: 'circle', bordered: true }),
    ),
)

export const AvatarTextDemo = staticDemo('AvatarTextDemo', (h) =>
  h.div
    .attr('style', line)
    .children(
      Avatar(h, { avatar: '星空' }),
      Avatar(h, { avatar: 'Lunar Lake', shape: 'circle' }),
      Avatar(h, { avatar: 'ab', fallback: 'text', size: 32 }),
      Avatar(h, { avatar: '银河', background: '#3956eb', size: 32 }),
      Avatar(h, { avatar: '彗星', size: 24, shape: 'circle' }),
      Avatar(h, { avatar: 'Twin Hills', size: 20 }),
      Avatar(h, { avatar: '轨道', variant: 'outlined', fallback: 'text', size: 40, shadow: true }),
    ),
)

export const GroupAvatarDemo = staticDemo('GroupAvatarDemo', (h) =>
  h.div.attr('style', line).children(
    GroupAvatar(h, { avatars: tiles.slice(0, 1), size: 48 }),
    GroupAvatar(h, { avatars: tiles.slice(0, 3), size: 48 }),
    GroupAvatar(h, { avatars: [{ avatar: photo, title: '蓝星云' }, ...tiles.slice(1, 7)], size: 48 }),
    GroupAvatar(h, { avatars: tiles.slice(0, 5), size: 48, grid: 'auto' }),
    GroupAvatar(h, { avatars: tiles, size: 48, grid: 3 }),
    GroupAvatar(h, {
      avatars: tiles.slice(0, 4),
      size: 48,
      cornerShape: 'circle',
      avatarShape: 'circle',
    }),
    GroupAvatar(h, { avatars: tiles.slice(0, 4), size: 32, cornerShape: 'squircle' }),
  ),
)

export const BadgeDemo = staticDemo('BadgeDemo', (h) =>
  h.div
    .attr('style', 'display: flex; flex-wrap: wrap; align-items: center; gap: 24px')
    .children(
      Badge(h, { count: 5 }, Avatar(h, { avatar: '蓝星云', size: 40 })),
      Badge(h, { count: 120 }, Avatar(h, { avatar: 'Arctic Sky', size: 40 })),
      Badge(h, { count: 12, overflowCount: 10, size: 'small' }, Avatar(h, { avatar: '流星', size: 40 })),
      Badge(h, { count: 0 }, Avatar(h, { avatar: '月光', size: 40 })),
      Badge(h, { count: 0, showZero: true }, Avatar(h, { avatar: 'Cosmic Jet', size: 40 })),
      Badge(h, { dot: true }, Avatar(h, { avatar: '彗星', size: 40, shape: 'circle' })),
      Badge(h, { count: 8 }),
      Badge(h, { count: 1000, overflowCount: 999, color: 'var(--lobe-color-info)' }),
      Badge(h, { count: 3, size: 'small', offset: [-4, 4] }, Avatar(h, { avatar: '极光', size: 40 })),
    ),
)

export const BadgeStatusDemo = staticDemo('BadgeStatusDemo', (h) =>
  h.div
    .attr('style', 'display: flex; flex-wrap: wrap; align-items: center; gap: 20px')
    .children(
      ...badgeStatuses.map(([status, text]) => Badge(h, { status, text })),
      Badge(h, { status: 'processing' }),
      Badge(h, { color: '#eb2f96', text: '自定义颜色' }),
    ),
)

const LiveMessage = UiSchema.TaggedEnum({ Toggle: {}, Add: { by: Schema.Number }, Clear: {} })

/** Swaps the image source and changes the count, so fallback and folding follow live updates. */
export const IdentityLiveDemo = Html.component({
  name: 'IdentityLiveDemo',
  model: Schema.Struct({ broken: Schema.Boolean, count: Schema.Number }),
  message: LiveMessage,
}).make({
  init: () => ({ broken: false, count: 98 }),
  update: {
    Toggle: ($) => $.evolve({ broken: !$.model.broken }),
    Add: ($, { by }) => $.evolve({ count: $.model.count + by }),
    Clear: ($) => $.evolve({ count: 0 }),
  },
  view: (h, { broken, count }) =>
    h.div
      .attr('style', 'display: flex; flex-wrap: wrap; align-items: center; gap: 12px')
      .children(
        Badge(h, { count }, Avatar(h, { avatar: broken ? brokenPhoto : photo, title: '蓝星云', size: 40 })),
        Button(h, { label: broken ? '恢复图片' : '图片失效', onPress: LiveMessage.Toggle() }),
        Button(h, { label: '+1', onPress: LiveMessage.Add({ by: 1 }) }),
        Button(h, { label: '清零', onPress: LiveMessage.Clear() }),
      ),
})

export function mount() {
  const slot = (name: string) => document.querySelector(`#${name} .effect`)!
  const fiber = Effect.runFork(
    Layer.launch(
      Layer.mergeAll(
        BrowserHost.mount(AvatarImageDemo, {}, slot('AvatarImage')),
        BrowserHost.mount(AvatarTextDemo, {}, slot('AvatarText')),
        BrowserHost.mount(GroupAvatarDemo, {}, slot('GroupAvatar')),
        BrowserHost.mount(BadgeDemo, {}, slot('Badge')),
        BrowserHost.mount(BadgeStatusDemo, {}, slot('BadgeStatus')),
        BrowserHost.mount(IdentityLiveDemo, {}, slot('Live')),
      ),
    ),
  )
  if (import.meta.hot) {
    import.meta.hot.accept((next) => next?.mount())
    import.meta.hot.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
  }
}
