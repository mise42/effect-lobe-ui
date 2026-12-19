import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import Upload, { UploadDragger } from '@lobehub/ui/es/Upload/index'
import { settings, namesOf } from './settings'

function Sample({ dragger }: { dragger: boolean }) {
  const [count, setCount] = useState(0)
  const [names, setNames] = useState('')
  const props = {
    ...settings,
    onFiles(files: File[]) {
      setCount((n) => n + 1)
      setNames(namesOf(files))
    },
  }
  return (
    <div className="upload-sample">
      {dragger ? (
        <>
          <UploadDragger {...props} title="点击或拖放文件" description="TXT、图片或 JSON" />
          <UploadDragger {...props} openFileDialogOnClick={false}>
            仅拖放
          </UploadDragger>
          <UploadDragger {...props} disabled>
            已禁用
          </UploadDragger>
        </>
      ) : (
        <div>
          <Upload {...props} multiple>
            选择文件
          </Upload>
          <Upload {...props} directory>
            选择目录
          </Upload>
          <Upload {...props} disabled>
            已禁用
          </Upload>
        </div>
      )}
      <output>{count ? `${count} · ${names}` : '未选择文件'}</output>
    </div>
  )
}

export function render(names: readonly string[]) {
  for (const name of names)
    createRoot(document.querySelector(`#${name} .reference`)!).render(
      <Sample dragger={name === 'UploadDragger'} />,
    )
}
