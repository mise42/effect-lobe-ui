import type { View } from 'effect/ui'
import type { Html } from 'effect/ui/html'
import { classes } from '../../lib/styles/page-tabs'
import { Tabs } from '../navigation/index'

export interface PageTab<Msg, Value extends string = string> {
  readonly value: Value
  readonly label: string
  readonly count?: number | View.Input<Msg>
  readonly content: View.Input<Msg>
}

/** Controlled dashboard navigation. Tabs owns roving focus, activation and panel visibility. */
export function PageTabs<Msg, Value extends string>(
  h: Html.H<Msg>,
  options: {
    readonly className?: string
    readonly label: string
    readonly tabs: ReadonlyArray<PageTab<Msg, Value>>
    readonly value: Value
    readonly onChange: (value: Value) => Msg
  },
) {
  return h.div
    .class('lobe-dashboard-page-tabs', classes.root, options.className)
    .attrs({ role: 'navigation', 'aria-label': options.label })
    .children(
      Tabs(h, {
        label: options.label,
        activeKey: options.value,
        onChange: (key) => options.onChange(options.tabs.find((tab) => tab.value === key)!.value),
        items: options.tabs.map(({ value, label, count, content }) => ({
          key: value,
          label: [
            label,
            count === undefined
              ? null
              : h.span
                  .class('lobe-dashboard-page-tabs__count', classes.count)
                  .children(typeof count === 'number' ? String(count) : count),
          ],
          children: content,
        })),
      }),
    )
}
