import clip from './orbit.webm?no-inline'

export const src = new URL(clip, location.href).href
export const playback = { src, fps: 24, frameStep: true, width: '100%' }
export const chapters = {
  src,
  width: '100%',
  sections: [
    { start: 4, title: 'Return' },
    { start: 0, title: 'Orbit' },
  ],
  markers: [{ time: 2, label: 'Point A', content: 'First pass', color: 'success' }],
}
export const embed = { url: new URLSearchParams(location.search).get('url') ?? src, title: 'Orbit · 8s' }
export const fallback = { url: 'relative.mov', texts: { unsupported: 'Unsupported video URL' } }
export const broken = { src: 'data:video/webm;base64,AA==', width: '100%' }
