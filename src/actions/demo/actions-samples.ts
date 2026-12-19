import { Schema } from 'effect'
import { UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Menu } from 'effect/ui/kit'
import { ActionIcon, Icon, Popover } from 'effect-lobe-ui'
import { icons } from '../../../demo/icons'

export const IconDemo = Html.component({
  name: 'IconDemo',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    h.div
      .class('icon-demo')
      .children(
        Icon(h, { icon: icons.search }),
        Icon(h, { icon: icons.check, size: 16 }),
        Icon(h, { icon: icons.bell, size: 'small' }),
        Icon(h, { icon: icons.bell, size: 'middle' }),
        Icon(h, { icon: icons.bell, size: 'large' }),
        Icon(h, { icon: icons.trash, size: 20, label: 'Delete' }),
      ),
})

const PopoverMessage = UiSchema.TaggedEnum({
  SetOpen: { open: Schema.Boolean },
  MarkRead: {},
})

export const PopoverDemo = Html.component({
  name: 'PopoverDemo',
  model: Schema.Struct({ open: Schema.Boolean, unread: Schema.Number }),
  message: PopoverMessage,
}).make({
  init: () => ({ open: false, unread: 2 }),
  update: {
    SetOpen: ($, { open }) => $.evolve({ open }),
    MarkRead: ($) => $.evolve({ unread: 0 }),
  },
  view: (h, { open, unread }) =>
    Popover(h, {
      open,
      onOpenChange: (open) => PopoverMessage.SetOpen({ open }),
      triggerAction: 'click',
      placement: 'bottomLeft',
      contentStyle: {
        width: '280px',
        maxWidth: 'calc(100vw - 32px)',
        padding: '8px',
      },
      trigger: ActionIcon(h, {
        icon: icons.bell,
        label: unread ? `提醒，${unread} 条未读` : '提醒',
      }),
      content: [
        h.div
          .class('popover-demo-head')
          .children(
            h.strong.children('提醒'),
            unread > 0 &&
              h.button
                .class('popover-demo-mark')
                .attr('type', 'button')
                .on('click', PopoverMessage.MarkRead())
                .children('全部标为已读'),
          ),
        h.p.class('popover-demo-body').children(unread ? `${unread} 条未读提醒` : '没有未读提醒'),
      ],
    }),
})

const items = ['Aa', 'AA'].map((label) => ({ label, value: label }))
const Edit = UiSchema.TaggedEnum({
  Open: { open: Schema.Boolean },
  Pick: { value: Schema.String },
})
export const ActionIconDemo = Html.component({
  name: 'ActionIconDemo',
  model: Schema.Struct({ open: Schema.Boolean, value: Schema.String }),
  message: Edit,
}).make({
  init: () => ({ open: false, value: 'Aa' }),
  update: {
    Open: ($, { open }) => $.evolve({ open }),
    Pick: ($, { value }) => $.evolve({ value, open: false }),
  },
  view: (h, { open, value }) =>
    h.div.class('icon-demo').children(
      ActionIcon(h, {
        icon: icons.check,
        size: 'small',
        label: '重置',
        onClick: Edit.Pick({ value: 'Aa' }),
      }),
      Menu(h, {
        props: { open, items, sideOffset: 6 },
        onEmit: {
          RequestedOpen: () => Edit.Open({ open: true }),
          RequestedClose: () => Edit.Open({ open: false }),
          Picked: ({ value }) => Edit.Pick({ value: String(value) }),
          Highlighted: () => undefined,
          RequestedQuery: () => undefined,
          Settled: () => undefined,
        },
        view: (menu) =>
          h.div.class('choice-root').children(
            menu.trigger({
              element: ActionIcon(h, { icon: icons.pencil, label: '大小写' }),
            }),
            menu
              .positioner(h.div.class('choice-positioner'))
              .children(
                menu
                  .popup(h.div.class('choice-popup'))
                  .children(
                    items.map(({ value }) =>
                      menu.item({ element: h.div.class('choice-item'), value }).children(value),
                    ),
                  ),
              ),
          ),
      }),
      ActionIcon(h, {
        icon: icons.trash,
        size: 'large',
        label: '删除',
        disabled: true,
      }),
      h.output(value),
    ),
})
