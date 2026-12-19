import { Schema } from 'effect'
import { Command, UiSchema, type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { AlertDialog, Button as KitButton, Drawer as KitDrawer } from 'effect/ui/kit'
import { classes } from '../../lib/styles/controls'

// Lobe UI 6.31 Drawer and confirmModal, drawn on the kit's Drawer and AlertDialog without React.

export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom'

const swipeOf = {
  left: 'left',
  right: 'right',
  top: 'up',
  bottom: 'down',
} as const
const size = (value: number | string) => (typeof value === 'number' ? `${value}px` : value)

// Lucide X (ISC), as lobe draws the close icon with lucide-react.
const closeIcon = (h: Html.H<any>) =>
  h.svg
    .attrs({
      width: '16',
      height: '16',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    })
    .children(h.path.attr('d', 'M18 6 6 18'), h.path.attr('d', 'm6 6 12 12'))

/**
 * A panel on an edge of the page, as Lobe's Drawer. The parent owns `open` and stores `onClose`
 * (close button, Escape, a press on the mask or a swipe) and `onOpen` (the optional trigger).
 * `keyboard: false` ignores Escape, `maskClosable: false` ignores presses outside, and
 * `mask: false` keeps the page usable. Drawers and Confirms drawn in `content` nest: only the top
 * one hears Escape, and focus goes back to the element that opened each one.
 * Pass `key` when another dialog shares the parent.
 */
export function Drawer<
  Msg,
  C extends View.Children<Msg>,
  F extends View.Children<Msg> = [],
  E extends View.Children<Msg> = [],
>(
  h: Html.H<Msg>,
  options: {
    readonly key?: string
    readonly open: boolean
    readonly title?: string
    readonly placement?: DrawerPlacement
    readonly width?: number | string
    readonly height?: number | string
    readonly mask?: boolean
    readonly maskClosable?: boolean
    readonly keyboard?: boolean
    readonly closable?: boolean
    readonly trigger?: string
    readonly onOpen?: NoInfer<Msg>
    readonly onClose: NoInfer<Msg>
    readonly extra?: E
    readonly content: C
    readonly footer?: F
  },
) {
  const placement = options.placement ?? 'right'
  const horizontal = placement === 'left' || placement === 'right'
  const mask = options.mask !== false
  const panelSize = horizontal
    ? {
        width: size(options.width ?? 378),
        height: options.height === undefined ? undefined : size(options.height),
      }
    : {
        height: size(options.height ?? 378),
        width: options.width === undefined ? undefined : size(options.width),
      }
  const closable = options.closable !== false
  const showHeader = options.title !== undefined || closable || options.extra !== undefined
  return KitDrawer(h, {
    key: options.key,
    props: {
      open: options.open,
      modal: mask,
      disablePointerDismissal: options.maskClosable === false,
      swipeDirection: swipeOf[placement],
    },
    onEmit: {
      RequestedOpen: () => options.onOpen,
      RequestedClose: ({ reason }) =>
        reason === 'escape-key' && options.keyboard === false ? undefined : options.onClose,
      Settled: () => undefined,
      Snapped: () => undefined,
    },
    view: (drawer) =>
      h.div.class('lobe-drawer-root').children(
        options.trigger !== undefined &&
          drawer
            .trigger(h.button.class(classes.buttonVariants.default))
            .attrs({
              'data-variant': 'default',
              'data-size': 'middle',
              'data-shape': 'default',
            })
            .children(options.trigger),
        drawer.portal(h.div)?.children(
          mask && drawer.backdrop(h.div.class('lobe-drawer-backdrop')),
          drawer.viewport(h.div.class('lobe-drawer-viewport').attr('data-placement', placement)).children(
            // Focus starts on the panel, as in Lobe: Tab then reaches the close button.
            drawer
              .initialFocus(drawer.popup(h.div.class('lobe-drawer-panel')))
              .attrs({
                'data-placement': placement,
                'data-mask': mask ? '' : undefined,
              })
              .style(panelSize)
              .children(
                showHeader &&
                  h.header
                    .class('lobe-drawer-header')
                    .children(
                      options.title !== undefined
                        ? drawer.title(h.h2.class('lobe-drawer-title')).children(options.title)
                        : h.span,
                      h.div
                        .class('lobe-drawer-extra')
                        .children(
                          options.extra !== undefined &&
                            h.span.class('lobe-drawer-extra-items').children(options.extra),
                          closable &&
                            drawer
                              .close(h.button.class('lobe-drawer-close').attr('aria-label', 'Close'))
                              .children(closeIcon(h)),
                        ),
                    ),
                drawer
                  .content(h.div.class('lobe-drawer-content'))
                  .children(h.div.class('lobe-drawer-body').children(options.content)),
                options.footer !== undefined && h.footer.class('lobe-drawer-footer').children(options.footer),
              ),
          ),
        ),
      ),
  })
}

export class ConfirmActionError extends Schema.TaggedError<ConfirmActionError>()('ConfirmActionError', {
  message: Schema.String,
}) {}

/**
 * Runs the confirmed action. The host provides it with
 * `ConfirmAction.toLayer(({ action }) => …)` and tells actions apart by the `action` prop.
 * Failing with `ConfirmActionError` keeps the Confirm open with the message.
 */
export class ConfirmAction extends Command.Service<ConfirmAction>()('effect-lobe-ui/ConfirmAction', {
  args: { action: Schema.String },
  success: Schema.Void,
  error: ConfirmActionError,
}) {}

const ConfirmMessage = UiSchema.TaggedEnum({
  Open: {},
  Cancel: {},
  Confirm: {},
  Done: { run: Schema.Number },
  Failed: { run: Schema.Number, message: Schema.String },
})

export const ConfirmEvents = UiSchema.TaggedEnum({
  Cancelled: {},
  Confirmed: { action: Schema.String },
})

/**
 * An asynchronous confirmation, as Lobe's `confirmModal` with an `onOk` that returns a promise.
 * The trigger opens an alert dialog with the Modal's look; focus starts on Cancel. Confirm runs
 * `ConfirmAction` once: until it ends, the OK button shows loading and ignores presses, and
 * Cancel, × and Escape keep the dialog open until the command completes.
 * Success closes it and emits `Confirmed` with the action; failure shows the message and allows
 * another try. A synchronous confirmation needs no service: use `Modal`.
 */
export const Confirm = Html.component({
  name: 'Confirm',
  props: Schema.Struct({
    trigger: Schema.String,
    triggerDanger: Schema.optional(Schema.Boolean),
    title: Schema.String,
    description: Schema.optional(Schema.String),
    okText: Schema.optional(Schema.String),
    cancelText: Schema.optional(Schema.String),
    danger: Schema.optional(Schema.Boolean),
    disabled: Schema.optional(Schema.Boolean),
    action: Schema.String,
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    // The action of the run in flight, or null; `run` tells its result from an older one.
    pending: Schema.NullOr(Schema.String),
    run: Schema.Number,
    error: Schema.NullOr(Schema.String),
  }),
  message: ConfirmMessage,
  events: ConfirmEvents,
}).make({
  init: () => ({ open: false, pending: null, run: 0, error: null }),
  update: {
    Open: ($) => ($.model.open || $.props.disabled ? $.model : $.evolve({ open: true, error: null })),
    Cancel: ($) =>
      $.model.pending !== null || !$.model.open
        ? $.model
        : $.evolve({ open: false }).emit(ConfirmEvents.Cancelled()),
    Confirm: ($) => {
      if ($.model.pending !== null || !$.model.open) return $.model
      const run = $.model.run + 1
      return $.evolve({ pending: $.props.action, run, error: null }).run(
        ConfirmAction.make({ action: $.props.action }).pipe(
          Command.match({
            onSuccess: () => ConfirmMessage.Done({ run }),
            onFailure: (error) => ConfirmMessage.Failed({ run, message: error.message }),
          }),
        ),
      )
    },
    Done: ($, { run }) => {
      const action = $.model.pending
      if (run !== $.model.run || action === null) return $.model
      return $.evolve({ open: false, pending: null }).emit(ConfirmEvents.Confirmed({ action }))
    },
    Failed: ($, { run, message }) =>
      run !== $.model.run || $.model.pending === null ? $.model : $.evolve({ pending: null, error: message }),
  },
  view: (h, model) => {
    const busy = model.pending !== null
    const lobeButton = (variant: 'default' | 'primary', danger: boolean | undefined) =>
      h.button
        .class(classes.buttonVariants[variant], danger ? 'lobe-confirm-danger' : undefined)
        .attrs({ 'data-variant': variant, 'data-size': 'middle', 'data-shape': 'default' })
    return AlertDialog(h, {
      props: { open: model.open },
      onEmit: {
        RequestedOpen: () => ConfirmMessage.Open(),
        RequestedClose: () => ConfirmMessage.Cancel(),
        Settled: () => undefined,
      },
      view: (dialog) =>
        h.span.class('lobe-confirm').children(
          dialog
            .trigger(lobeButton('default', h.props.triggerDanger))
            .prop('disabled', h.props.disabled === true)
            .children(h.props.trigger),
          dialog.portal(h.div)?.children(
            dialog.backdrop(h.div.class('lobe-modal-backdrop')),
            dialog.viewport(h.div.class('lobe-modal-viewport')).children(
              dialog
                .popup(h.div.class('lobe-modal-popup lobe-confirm-popup'))
                .attr('aria-busy', busy ? 'true' : undefined)
                .children(
                  h.header(
                    dialog.title(h.h2).children(h.props.title),
                    dialog
                      .close(
                        h.button.class('lobe-modal-close lobe-confirm-close').attr('aria-label', 'Close'),
                      )
                      .attr('aria-disabled', busy ? 'true' : undefined)
                      .children(closeIcon(h)),
                  ),
                  h.div
                    .class('lobe-confirm-body')
                    .children(
                      h.props.description !== undefined &&
                        dialog.description(h.p).children(h.props.description),
                      model.error !== null &&
                        h.div.class('lobe-confirm-error').attr('role', 'alert').children(model.error),
                    ),
                  h.footer(
                    dialog
                      .initialFocus(dialog.close(lobeButton('default', false)))
                      .attr('aria-disabled', busy ? 'true' : undefined)
                      .children(h.props.cancelText ?? '取消'),
                    KitButton(h, {
                      element: lobeButton('primary', h.props.danger),
                      props: { disabled: busy, focusableWhenDisabled: true },
                      onPress: ConfirmMessage.Confirm(),
                    })
                      .attrs({
                        'data-loading': busy ? '' : undefined,
                        'aria-busy': busy ? 'true' : undefined,
                      })
                      .children(
                        h.span.class('lobe-confirm-spinner').attr('aria-hidden', 'true'),
                        h.props.okText ?? '确定',
                      ),
                  ),
                ),
            ),
          ),
        ),
    })
  },
})
