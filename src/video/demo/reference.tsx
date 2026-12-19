import { createRoot } from 'react-dom/client'
import Video from '@lobehub/ui/es/Video/index'
import VideoEmbed from '@lobehub/ui/es/VideoEmbed/index'
import { playback, chapters, embed, fallback, broken } from './samples'

export function render() {
  const samples = [
    <Video {...playback} />,
    <Video {...chapters} />,
    <VideoEmbed {...embed} />,
    <VideoEmbed {...fallback} />,
    <Video {...broken} />,
  ]
  document.querySelectorAll('.reference').forEach((node, i) => createRoot(node).render(samples[i]))
}
