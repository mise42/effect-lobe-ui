import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import ImageGallery from '@lobehub/ui/es/ImageGallery/index'
import Image, { PreviewGroup } from '@lobehub/ui/es/Image/index'
import ImageGrid from '@lobehub/ui/es/ImageGrid/index'
import ImageSelect from '@lobehub/ui/es/ImageSelect/ImageSelect'
import { gallery, grid, grouped, options, still } from './data'

const samples = {
  ImageGrid: <ImageGrid {...grid} images={[...grid.images]} />,
  ImageGallery: <ImageGallery {...gallery} />,
  ImageSelect: <ImageSelect options={options} defaultValue="朝霞" />,
  Below: <ImageGallery {...still} />,
  PreviewGroup: (
    <PreviewGroup>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {grouped.map(({ previewSrc, preview, ...props }) => (
          <div key={props.alt}>
            <Image {...props} preview={previewSrc ? { src: previewSrc } : preview} />
            <small>{props.alt}</small>
          </div>
        ))}
      </div>
    </PreviewGroup>
  ),
}
for (const [id, sample] of Object.entries(samples)) {
  createRoot(document.querySelector(`#${id} .reference`)!).render(
    <MotionProvider motion={motion}>{sample}</MotionProvider>,
  )
}
