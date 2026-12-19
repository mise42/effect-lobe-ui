const landscape = (width: number, sky: string, ridge: string) =>
  'data:image/svg+xml;base64,' +
  btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${(width * 2) / 3}" viewBox="0 0 300 200">
    <rect width="300" height="200" fill="${sky}"/>
    <circle cx="214" cy="64" r="32" fill="#fff0ca"/>
    <path d="M0 126L95 51L210 152L300 89V200H0Z" fill="${ridge}"/>
    <path d="M0 97Q67 174 180 130T300 116V200H0Z" fill="#152644"/>
  </svg>`)

export const sunrise = { src: landscape(960, '#f9ab87', '#ae5868'), alt: '日出' }
export const twilight = {
  src: landscape(216, '#8daae7', '#455995'),
  previewSrc: landscape(1440, '#8daae7', '#455995'),
  alt: '暮色',
}
export const broken = 'data:image/png;base64,AAAA'
