import { useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Button from '@lobehub/ui/es/Button/index'
import Pagination from '@lobehub/ui/es/Pagination/index'
import { boundaryPresets, customPageSizes, formatTotal } from './pagination-data'
import type { RowName } from './pagination-main'

const samples: Record<RowName, () => ReactNode> = {
  basic() {
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [changes, setChanges] = useState(0)
    return (
      <div className="pg-stack">
        <Pagination
          total={120}
          current={page}
          pageSize={pageSize}
          showSizeChanger={false}
          showQuickJumper
          showTotal={formatTotal}
          onChange={(nextPage, nextSize) => {
            setPage(nextPage)
            setPageSize(nextSize)
            setChanges((c) => c + 1)
          }}
        />
        <output className="pg-log" data-probe="state">
          page={page} size={pageSize} changes={changes}
        </output>
      </div>
    )
  },
  boundaries() {
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [hideSingle, setHideSingle] = useState(false)
    return (
      <div className="pg-stack">
        <div className="pg-actions">
          {boundaryPresets.map((n) => (
            <Button
              key={n}
              onClick={() => {
                setTotal(n)
                const maxPage = Math.max(1, Math.ceil(n / pageSize))
                setPage((p) => Math.min(p, maxPage))
              }}
            >
              total={n}
            </Button>
          ))}
          <Button onClick={() => setHideSingle((v) => !v)}>
            {hideSingle ? '显示单页' : '隐藏单页'}
          </Button>
        </div>
        <Pagination
          total={total}
          current={page}
          pageSize={pageSize}
          hideOnSinglePage={hideSingle}
          showTotal={formatTotal}
          onChange={(nextPage, nextSize) => {
            setPage(nextPage)
            setPageSize(nextSize)
          }}
        />
        <output className="pg-log" data-probe="state">
          total={total} page={page} size={pageSize} hide={String(hideSingle)}
        </output>
      </div>
    )
  },
  'size-changer'() {
    const [page, setPage] = useState(5)
    const [pageSize, setPageSize] = useState(10)
    return (
      <div className="pg-stack">
        <Pagination
          total={120}
          current={page}
          pageSize={pageSize}
          showLessItems
          showSizeChanger
          pageSizeOptions={[...customPageSizes]}
          showTotal={formatTotal}
          onChange={(nextPage, nextSize) => {
            setPage(nextPage)
            setPageSize(nextSize)
          }}
        />
        <output className="pg-log" data-probe="state">
          page={page} size={pageSize}
        </output>
      </div>
    )
  },
  'quick-jumper'() {
    const [page, setPage] = useState(2)
    return (
      <div className="pg-stack">
        <Pagination
          total={60}
          current={page}
          pageSize={10}
          showSizeChanger={false}
          showQuickJumper={{ goButton: '跳转' }}
          onChange={(nextPage) => setPage(nextPage)}
        />
        <output className="pg-log" data-probe="state">
          page={page}
        </output>
      </div>
    )
  },
  simple() {
    const [page, setPage] = useState(3)
    const [roPage, setRoPage] = useState(2)
    return (
      <div className="pg-stack">
        <Pagination total={80} current={page} pageSize={10} simple onChange={(p) => setPage(p)} />
        <Pagination
          total={40}
          current={roPage}
          pageSize={10}
          simple={{ readOnly: true }}
          onChange={(p) => setRoPage(p)}
        />
        <output className="pg-log" data-probe="state">
          simple={page} readonly={roPage}
        </output>
      </div>
    )
  },
  'small-less'() {
    const [page, setPage] = useState(10)
    const [pageSize, setPageSize] = useState(10)
    return (
      <div className="pg-stack">
        <Pagination
          total={200}
          current={page}
          pageSize={pageSize}
          size="small"
          showLessItems
          showSizeChanger
          onChange={(nextPage, nextSize) => {
            setPage(nextPage)
            setPageSize(nextSize)
          }}
        />
        <output className="pg-log" data-probe="state">
          page={page} size={pageSize}
        </output>
      </div>
    )
  },
  'align-responsive'() {
    const [page, setPage] = useState(4)
    return (
      <div className="pg-stack">
        <Pagination
          total={80}
          current={page}
          pageSize={10}
          align="end"
          responsive
          showSizeChanger={false}
          onChange={(p) => setPage(p)}
        />
        <output className="pg-log" data-probe="state">
          page={page}
        </output>
      </div>
    )
  },
  disabled() {
    const [changes, setChanges] = useState(0)
    return (
      <div className="pg-stack">
        <Pagination
          total={50}
          current={3}
          pageSize={10}
          disabled
          showSizeChanger
          showQuickJumper={{ goButton: true }}
          onChange={() => setChanges((c) => c + 1)}
        />
        <output className="pg-log" data-probe="state">
          changes={changes}
        </output>
      </div>
    )
  },
}

export function render(names: readonly RowName[]) {
  for (const name of names) {
    const Sample = samples[name]
    createRoot(document.querySelector(`#${name} .reference`)!).render(
      <MotionProvider motion={motion}>
        <Sample />
      </MotionProvider>,
    )
  }
}
