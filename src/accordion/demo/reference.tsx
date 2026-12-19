import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import Accordion, {
  AccordionRoot,
  AccordionItem,
  AccordionHeader,
  AccordionTrigger,
  AccordionPanel,
  type AccordionItemType,
} from '@lobehub/ui/es/Accordion/index'

function Multiple({ items }: { items: AccordionItemType[] }) {
  const [value, setValue] = useState(['size'])
  return (
    <Accordion
      value={value}
      onValueChange={setValue}
      items={items.map((item) =>
        item.key === 'color'
          ? {
              ...item,
              action: (
                <button type="button" onClick={() => setValue([])}>
                  全部收起
                </button>
              ),
            }
          : item,
      )}
    />
  )
}

export function render(items: AccordionItemType[]) {
  const root = (id: string) => createRoot(document.querySelector(`#${id} .reference`)!)
  root('multiple').render(<Multiple items={items} />)
  root('single').render(
    <Accordion
      items={items}
      defaultValue={['size']}
      multiple={false}
      variant="outlined"
      indicatorPlacement="end"
      keepMounted
    />,
  )
  root('disabled').render(
    <AccordionRoot disabled value={['size']} variant="filled" indicatorPlacement="inline">
      <AccordionItem value="size">
        <AccordionHeader>
          <AccordionTrigger>{items[0].title}</AccordionTrigger>
        </AccordionHeader>
        <AccordionPanel>{items[0].children}</AccordionPanel>
      </AccordionItem>
    </AccordionRoot>,
  )
}
