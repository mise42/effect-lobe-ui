import { Schema } from 'effect'
import { UiSchema, View } from 'effect/ui'
import { Html, HtmlCommand } from 'effect/ui/html'
import { Button as KitButton } from 'effect/ui/kit'
import { classes } from '../../lib/styles/controls'
import { Icon, type IconNode } from '../actions/index'

type Child<Msg> = View.Content<Msg> | string | false | null | undefined

export function Tag<Msg>(
  h: Html.H<Msg>,
  options: {
    readonly label: View.Input<Msg>
    readonly color?: 'success' | 'warning' | 'error' | 'info' | 'processing'
    readonly size?: 'small' | 'middle' | 'large'
    readonly variant?: 'filled' | 'outlined' | 'borderless'
    readonly title?: string
  },
) {
  const variant = options.variant ?? 'filled'
  return h.span
    .class('lobe-feedback-tag')
    .attrs({
      title: options.title,
      'data-color': options.color,
      'data-size': options.size ?? 'middle',
      'data-variant': variant,
    })
    .children(h.span.class('lobe-feedback-tag-text').children(options.label))
}

// Lucide 1.x path data for the icons Lobe's Alert picks by type (XCircle, AlertTriangle, CheckCircle, Info).
const alertType = Schema.Literals(['info', 'success', 'warning', 'error'])
const alertIcons: Record<typeof alertType.Type, IconNode> = {
  error: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', { d: 'm15 9-6 6' }],
    ['path', { d: 'm9 9 6 6' }],
  ],
  warning: [
    ['path', { d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3' }],
    ['path', { d: 'M12 9v4' }],
    ['path', { d: 'M12 17h.01' }],
  ],
  success: [
    ['path', { d: 'M21.801 10A10 10 0 1 1 17 3.335' }],
    ['path', { d: 'm9 11 3 3L22 4' }],
  ],
  info: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', { d: 'M12 16v-4' }],
    ['path', { d: 'M12 8h.01' }],
  ],
}

function alertRoot<Msg>(h: Html.H<Msg>, type: typeof alertType.Type, detailed: boolean, banner: boolean) {
  return h.div.class('lobe-feedback-alert').attrs({
    role: 'alert',
    'data-alert-type': type,
    'data-detailed': `${detailed}`,
    'data-banner': banner ? '' : undefined,
  })
}

const message = UiSchema.TaggedEnum({ Close: {}, Removed: {} })
const events = UiSchema.TaggedEnum({ Close: {}, AfterClose: {} })
const DismissibleAlert = Html.component({
  name: 'Alert',
  props: Schema.Struct({
    type: alertType,
    detailed: Schema.Boolean,
    banner: Schema.Boolean,
    disabled: Schema.Boolean,
    label: Schema.String,
  }),
  slots: ['content', 'closeIcon'],
  model: Schema.Struct({ closed: Schema.Boolean }),
  message,
  events,
}).make({
  init: () => ({ closed: false }),
  update: {
    Close: ($) =>
      $.model.closed || $.props.disabled
        ? $.model
        : $.evolve({ closed: true }).emit(events.Close()).run(HtmlCommand.waitForPaint(message.Removed)),
    Removed: ($) => $.emit(events.AfterClose()),
  },
  view: (h, { closed }) => {
    if (closed) return View.text('')
    const { type, detailed, banner, disabled, label } = h.props
    return alertRoot(h, type, detailed, banner).children(
      h.slots.content,
      KitButton(h, { props: { disabled }, onPress: message.Close() })
        .class('lobe-feedback-alert-close')
        .attr('aria-label', label)
        .children(h.slots.closeIcon),
    )
  },
})

const isIconNode = <Msg>(icon: IconNode | View.Content<Msg>): icon is IconNode => Array.isArray(icon)

interface AlertClose<Msg> {
  readonly disabled?: boolean
  readonly 'aria-label'?: string
  readonly closeIcon?: View.Input<Msg>
  readonly onClose?: Msg
  readonly afterClose?: Msg
}

interface AlertOptions<Msg> {
  readonly key?: string
  readonly type?: keyof typeof alertIcons
  readonly title: View.Input<Msg>
  readonly description?: View.Input<Msg>
  readonly banner?: boolean
  readonly closable?: boolean | AlertClose<Msg>
  readonly onClose?: Msg
  readonly afterClose?: Msg
  readonly closeIcon?: View.Input<Msg>
  readonly showIcon?: boolean
  readonly icon?: IconNode | View.Content<Msg>
  /** Any content, or a label and message for Lobe's built-in small button. */
  readonly action?: Child<Msg> | AlertAction<Msg>
}

// Static alerts remain div builders so callers can chain attributes and styles.
export function Alert<Msg>(
  h: Html.H<Msg>,
  options: AlertOptions<Msg> & { readonly closable?: false },
): ReturnType<typeof alertRoot<Msg>>
export function Alert<Msg>(h: Html.H<Msg>, options: AlertOptions<Msg>): View.Content<Msg>
export function Alert<Msg>(h: Html.H<Msg>, options: AlertOptions<Msg>) {
  const type = options.type ?? 'info'
  const detailed = options.description !== undefined && options.description !== null
  const action = options.action
  const icon = options.icon ?? alertIcons[type]
  const content = [
    options.showIcon !== false &&
      h.span
        .class('lobe-feedback-alert-icon')
        .attr('aria-hidden', 'true')
        .children(isIconNode(icon) ? Icon(h, { icon, size: detailed ? 18 : 16 }) : icon),
    h.div
      .class('lobe-feedback-alert-content')
      .children(
        h.div.class('lobe-feedback-alert-title').children(options.title),
        detailed && h.div.class('lobe-feedback-alert-description').children(options.description),
      ),
    action &&
      h.div.class('lobe-feedback-alert-action').children(
        isAlertAction(action)
          ? KitButton(h, { props: { disabled: action.disabled }, onPress: action.onPress })
              .class(`${classes.buttonVariants.default} lobe-feedback-small-button`)
              .attrs({ 'data-variant': 'default', 'data-size': 'small', 'data-shape': 'default' })
              .children(action.label)
          : action,
      ),
  ]
  const banner = options.banner ?? false
  if (!options.closable) return alertRoot(h, type, detailed, banner).children(content)
  const close = typeof options.closable === 'object' ? options.closable : {}
  const closeIcon =
    close.closeIcon ??
    options.closeIcon ??
    Icon(h, { icon: [['path', { d: 'M18 6 6 18M6 6l12 12' }]], size: 14 })
  return DismissibleAlert<Msg, never, { content: View.Input<Msg>; closeIcon: View.Input<Msg> }>(h, {
    key: options.key,
    props: {
      type,
      detailed,
      banner,
      disabled: close.disabled ?? false,
      label: close['aria-label'] ?? 'Close alert',
    },
    slots: { content, closeIcon },
    onEmit: {
      Close: () => close.onClose ?? options.onClose,
      AfterClose: () => close.afterClose ?? options.afterClose,
    },
  })
}

/** Lobe's `action={{ label, onClick }}` form, rendered as a small default button. */
export interface AlertAction<Msg> {
  readonly label: string
  readonly onPress?: Msg
  readonly disabled?: boolean
}

const isAlertAction = <Msg>(action: Child<Msg> | AlertAction<Msg>): action is AlertAction<Msg> =>
  typeof action === 'object' && action !== null && 'label' in action && typeof action.label === 'string'
