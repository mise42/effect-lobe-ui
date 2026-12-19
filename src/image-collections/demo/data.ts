const images = ['朝霞', '薄雾', '山谷', '暮色', '湖畔', '清晨'].map((caption, i) => {
  const sky = ['#f9ab87', '#abcbde', '#84c5b6', '#958dd4', '#639acd', '#ffd993'][i]
  const url =
    'data:image/svg+xml;base64,' +
    btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 300 200">
    <rect width="300" height="200" fill="${sky}"/>
    <circle cx="${195 - i * 16}" cy="${55 + i * 6}" r="29" fill="#fff0ca"/>
    <path d="M0 126L${85 + i * 9} 56L210 152L300 89V200H0Z" fill="#152644" opacity=".42"/>
    <path d="M0 97Q67 174 180 130T300 116V200H0Z" fill="#152644"/></svg>`)
  return { url, caption }
})
export const grid = {
  layout: 'bento',
  columns: 3.7,
  images: [
    { ...images[0], description: '晨光中的山峰' },
    { ...images[1], href: ' https://example.org ' },
    { ...images[2], href: 'data:,ignored' },
    { url: '' },
  ],
} as const
export const gallery = { images, captionPlacement: 'overlay' as const }
export const grouped = images.slice(0, 3).map(({ url, caption }, i) => ({
  src: url,
  alt: caption,
  width: '100%',
  height: 96,
  objectFit: 'contain' as const,
  variant: i === 1 ? ('outlined' as const) : ('borderless' as const),
  preview: i !== 1,
  previewSrc: i === 2 ? url + '#original' : undefined,
}))
export const options = images
  .slice(0, 2)
  .map(({ url, caption }) => ({ img: url, label: caption, value: caption }))
export const still = { images: images.slice(3), columns: 9, preview: false }
