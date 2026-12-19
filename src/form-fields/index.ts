import { Schema } from 'effect'
import { UiSchema, type View } from 'effect/ui'
import { Html, HtmlSubscription } from 'effect/ui/html'
import { Collapsible, Field } from 'effect/ui/kit'
import { classes as c } from '../../lib/styles/form-fields'
import { Icon, type IconNode } from '../actions/index'
import { Tag } from '../feedback/index'

type Variant = 'borderless' | 'outlined' | 'filled'
type Title<Msg> = {
  readonly avatar?: View.Input<Msg>
  readonly desc?: View.Input<Msg>
  readonly tag?: string
  readonly tagProps?: Omit<Parameters<typeof Tag>[1], 'label'>
}

export function FormTitle<Msg>(h: Html.H<Msg>, options: Title<Msg> & { readonly title: View.Input<Msg> }) {
  return renderTitle(h, options)
}

function renderTitle<Msg>(
  h: Html.H<Msg>,
  options: Title<Msg> & { readonly title: View.Input<Msg> },
  description?: View.Part<string, []>,
) {
  return h.div
    .class('effect-form-title')
    .children(
      options.avatar,
      h.div
        .class(`effect-form-title-content ${c.content}`)
        .children(
          h.div
            .class(`effect-form-title-text ${c.title}`)
            .children(
              options.title,
              options.tag ? Tag(h, { ...options.tagProps, label: options.tag }) : null,
            ),
          options.desc && (description ? description(h.small) : h.small).class(c.desc).children(options.desc),
        ),
    )
}

export function FormDivider<Msg>(h: Html.H<Msg>, options: { readonly visible?: boolean } = {}) {
  return h.div.attr('role', 'separator').class(options.visible === false ? c.hidden : c.divider)
}

type Control = View.Part<'input' | 'select' | 'textarea' | 'button', []>

export function FormField<Msg>(
  h: Html.H<Msg>,
  options: Title<Msg> & {
    readonly key?: string
    readonly name?: string
    readonly label?: View.Input<Msg>
    readonly required?: boolean
    readonly disabled?: boolean
    readonly hidden?: boolean
    readonly divider?: boolean
    readonly variant?: Variant
    readonly layout?: 'horizontal' | 'vertical'
    readonly minWidth?: number | string
    /** Pass the validation result from the parent model. */
    readonly error?: string
    /** Apply control to the actual input, e.g. control(h.input), before composing other Kit parts. */
    readonly children: (control: Control) => View.Input<Msg>
  },
) {
  if (options.hidden) return null
  const { name, layout, minWidth, desc, error } = options
  const described = !!desc
  return [
    options.divider && FormDivider(h, { visible: (options.variant ?? 'borderless') !== 'borderless' }),
    Field(h, {
      key: options.key ?? name,
      props: { disabled: options.disabled, invalid: !!error, described },
      view: (field) => {
        const control: Control = (element) => {
          const input = field.control(element)
          const named = name ? input.attr('name', name) : input
          return options.required ? named.attr('required', '') : named
        }
        return field
          .root(h.div.class(`${c[layout ?? 'horizontal']} ${layout ? '' : 'effect-form-auto'}`))
          .children(
            field.label(h.label.class(c.label)).children(
              renderTitle(
                h,
                {
                  ...options,
                  title: options.label,
                },
                field.description,
              ),
            ),
            h.div
              .class(`effect-form-control ${layout === 'vertical' ? c.verticalControl : c.control}`)
              .style({ minWidth: typeof minWidth === 'number' ? `${minWidth}px` : minWidth || undefined })
              .children(options.children(control), field.error(h.div.class(c.error))?.children(error)),
          )
      },
    }),
  ]
}

const Change = UiSchema.TaggedEnum({ Toggled: { open: Schema.Boolean }, Resized: { mobile: Schema.Boolean } })
const Events = UiSchema.TaggedEnum({ Collapsed: { active: Schema.Boolean } })
const Group = Html.component({
  name: 'FormGroup',
  props: Schema.Struct({ active: Schema.optional(Schema.Boolean), defaultActive: Schema.Boolean }),
  model: Schema.Struct({ open: Schema.Boolean, mobile: Schema.Boolean }),
  message: Change,
  events: Events,
}).make({
  init: ($) => ({ open: $.props.defaultActive, mobile: false }),
  subscriptions: () => [
    HtmlSubscription.onMediaQuery('(max-width: 575px)', (mobile) => Change.Resized({ mobile })),
  ],
  update: {
    Resized: ($, { mobile }) => $.evolve({ mobile }),
    Toggled: ($, { open }) => $.evolve({ open }).emit(Events.Collapsed({ active: open })),
  },
  parts: (p, model) =>
    p.child(Collapsible, {
      props: { open: p.props.active ?? model.open },
      onEmit: { Toggled: ({ open }) => Change.Toggled({ open }), Settled: () => undefined },
      parts: (parts) => ({ ...parts, mobile: model.mobile }),
    }),
})

export function FormGroup<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly title?: View.Input<Msg>
    readonly icon?: IconNode
    readonly desc?: View.Input<Msg>
    readonly extra?: View.Input<Msg>
    readonly variant?: Variant
    readonly collapsible?: boolean
    readonly active?: boolean
    readonly defaultActive?: boolean
    readonly onCollapse?: (active: boolean) => Msg
    readonly children: View.Input<Msg>
  },
) {
  const { variant = 'borderless', title, desc, extra, icon, children } = options
  const plain = variant === 'borderless'
  return Group(h, {
    key: options.key,
    props: { active: options.active, defaultActive: options.defaultActive ?? true },
    onEmit: ({ active }) => options.onCollapse?.(active),
    view: (group) => {
      const heading = h.div
        .class(group.mobile ? c.mobileTitle : plain ? c.borderlessTitle : c.groupTitle)
        .children(icon && Icon(h, { icon }), h.div(title, desc && h.div.class(c.groupDesc).children(desc)))
      if (group.mobile)
        return h.div(
          h.div.class(c.mobileHeader).children(heading, extra),
          h.div.class(c.mobileBody).children(children),
        )
      const filled = variant === 'filled'
      const root = h.div.class(plain ? '' : filled ? `effect-form-filled ${c.filled}` : c.outlined)
      const header = h.div.class(plain ? c.borderlessHeader : c.header)
      const body = h.div
        .attr('data-form-group-body', 'true')
        .class(
          plain
            ? c.body
            : `effect-form-boxed-body ${filled ? `effect-form-filled-body ${c.filledBody}` : c.boxed}`,
        )
        .children(children)
      if (!(options.collapsible ?? !plain))
        return root.children(title && header.children(heading, extra), body)
      return group
        .root(root)
        .children(
          header.children(
            group
              .trigger(h.button.class(c.trigger))
              .children(heading, Icon(h, { icon: [['path', { d: 'm6 9 6 6 6-6' }]], className: c.chevron })),
            extra,
          ),
          group.panel(h.div.class(c.panel))?.children(body),
        )
    },
  })
}
