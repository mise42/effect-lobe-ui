import { createRoot } from 'react-dom/client'
import ComparisonTable, { type ComparisonTableProps } from '@lobehub/ui/es/ComparisonTable/index'

export function render(slot: Element, props: ComparisonTableProps) {
  createRoot(slot).render(
    <ComparisonTable
      {...props}
      badgeRender={props.recommendedLabel ? (label) => <em>{label}</em> : undefined}
    />,
  )
}
