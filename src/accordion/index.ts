import type { Component, View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { Accordion as KitAccordion, AccordionItem as KitItem } from 'effect/ui/kit'
import { classes } from '../../lib/styles/accordion'

export type AccordionVariant = 'borderless' | 'filled' | 'outlined'
export type AccordionIndicatorPlacement = 'start' | 'inline' | 'end'
export type AccordionItemType<Msg> = {
  readonly key: string
  readonly title: View.Input<Msg>
  readonly children?: View.Input<Msg>
  readonly disabled?: boolean
  readonly action?: View.Input<Msg>
  readonly alwaysShowAction?: boolean
}

type Slot = 'root' | 'item' | 'header' | 'trigger' | 'action' | 'panel' | 'content'
type Appearance = {
  readonly variant?: AccordionVariant
  readonly indicatorPlacement?: AccordionIndicatorPlacement
  readonly hideIndicator?: boolean
  readonly classNames?: Partial<Record<Slot, string>>
  readonly styles?: Partial<Record<Slot, string>>
}
type Options<Msg> = Appearance & {
  readonly key?: string
  readonly value: readonly string[]
  readonly onValueChange?: (value: readonly string[]) => NoInfer<Msg>
  readonly multiple?: boolean
  readonly disabled?: boolean
  readonly keepMounted?: boolean
  readonly gap?: number
  readonly className?: string
  readonly style?: string
}
type Item = Appearance & { readonly part: Component.Headless.Parts<typeof KitItem> }

function slot(options: Appearance, name: Slot, look: string) {
  const base = name === 'root' ? 'lobe-accordion' : `lobe-accordion__${name}`
  return `${base} ${look} ${options.classNames?.[name] ?? ''}`
}

/** Controlled like Kit, but with Lobe's multiple-open default. */
export function AccordionRoot<Msg>(
  h: Html.H<Msg>,
  options: Options<Msg> & {
    readonly view: (appearance: Appearance) => View.Input<Msg, Component.Shared.Of<typeof KitAccordion>>
  },
) {
  const {
    key,
    multiple = true,
    disabled,
    keepMounted,
    value,
    onValueChange,
    gap,
    variant = 'borderless',
    indicatorPlacement = 'start',
    hideIndicator,
    classNames,
    styles,
  } = options
  const style = [gap !== undefined && `gap:${gap}px`, options.style, options.styles?.root]
    .filter(Boolean)
    .join(';')
  return KitAccordion(h, {
    key,
    props: { multiple, disabled, keepMounted, value },
    onEmit: onValueChange && { Toggled: ({ value }: { value: readonly string[] }) => onValueChange(value) },
    view: (root) =>
      root
        .root(
          h.div
            .class(`${slot(options, 'root', classes.variants[variant].root)} ${options.className ?? ''}`)
            .attrs({
              'data-variant': variant,
              'data-indicator-placement': indicatorPlacement,
              style: style || undefined,
            }),
        )
        .children(options.view({ variant, indicatorPlacement, hideIndicator, classNames, styles })),
  })
}

export function AccordionItem<Msg>(
  h: Html.H<Msg>,
  options: Appearance & {
    readonly value: string
    readonly disabled?: boolean
    readonly keepMounted?: boolean
    readonly view: (item: Item) => View.Input<Msg>
  },
) {
  const { value, disabled, keepMounted, variant = 'borderless' } = options
  return KitItem(h, {
    key: value,
    props: { value, disabled, keepMounted },
    view: (part) =>
      part
        .root(
          h.div
            .class(slot(options, 'item', classes.variants[variant].item))
            .attr('style', options.styles?.item),
        )
        .children(options.view({ ...options, part })),
  })
}

export function AccordionHeader<Msg>(h: Html.H<Msg>, item: Item, children: View.Input<Msg>) {
  const look = classes.variants[item.variant ?? 'borderless']
  const inline = item.indicatorPlacement === 'inline' && item.variant !== 'outlined'
  return item.part
    .header(
      h.h3
        .class(
          slot(item, 'header', inline ? `${look.headerInline} lobe-accordion-header-inline` : look.header),
        )
        .attr('style', item.styles?.header),
    )
    .children(children)
}

export function AccordionTrigger<Msg>(h: Html.H<Msg>, item: Item, children: View.Input<Msg>) {
  const placement = item.indicatorPlacement ?? 'start'
  const inline = placement === 'inline'
  const size = inline ? '7' : '16'
  const indicator =
    !item.hideIndicator &&
    h.span
      .class(`lobe-accordion__indicator ${classes.indicator[placement]}`)
      .attr('aria-hidden', 'true')
      .children(
        h.svg
          .attrs({
            width: size,
            height: size,
            viewBox: '0 0 24 24',
            fill: inline ? 'currentColor' : 'none',
            stroke: 'currentColor',
            'stroke-width': inline ? '1' : '2',
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          })
          .children(
            h.path.attr(
              'd',
              inline ? 'M5 3v18l15-9z' : placement === 'end' ? 'm6 9 6 6 6-6' : 'm9 18 6-6-6-6',
            ),
          ),
      )
  return item.part
    .trigger(
      h.button
        .class(slot(item, 'trigger', classes.variants[item.variant ?? 'borderless'].trigger))
        .attr('style', item.styles?.trigger),
    )
    .children(placement === 'start' && indicator, children, placement !== 'start' && indicator)
}

export function AccordionPanel<Msg>(h: Html.H<Msg>, item: Item, children: View.Input<Msg>) {
  const look = classes.variants[item.variant ?? 'borderless']
  const placement = item.indicatorPlacement ?? 'start'
  const content =
    placement === 'inline'
      ? look.contentInline
      : placement === 'start' && !item.hideIndicator
        ? look.contentIndent
        : look.content
  return item.part
    .panel(h.div.class(slot(item, 'panel', classes.panel)).attr('style', item.styles?.panel))
    ?.children(
      h.div
        .class(slot(item, 'content', content))
        .attr('style', item.styles?.content)
        .children(children),
    )
}

export function Accordion<Msg>(
  h: Html.H<Msg>,
  options: Options<Msg> & { readonly items: readonly AccordionItemType<Msg>[] },
) {
  const look = classes.variants[options.variant ?? 'borderless']
  return AccordionRoot(h, {
    ...options,
    view: (appearance) =>
      options.items.map(({ key, title, children, disabled, action, alwaysShowAction }) =>
        AccordionItem(h, {
          ...appearance,
          value: key,
          disabled,
          view: (item) => [
            AccordionHeader(h, item, [
              AccordionTrigger(h, item, title),
              action &&
                h.div
                  .class(
                    `accordion-action ${slot(item, 'action', alwaysShowAction ? look.actionVisible : look.action)}`,
                  )
                  .attr('style', item.styles?.action)
                  .children(action),
            ]),
            AccordionPanel(h, item, children),
          ],
        }),
      ),
  })
}
