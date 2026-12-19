import { createRoot } from 'react-dom/client'
import Hotkey from '@lobehub/ui/es/Hotkey/index'
import type { HotkeyProps } from 'effect-lobe-ui'

export function render(samples: Record<string, HotkeyProps>) {
  for (const [name, { keys, isApple, compact, variant, inverseTheme, label }] of Object.entries(samples)) {
    createRoot(document.querySelector(`#${name} .reference`)!).render(
      <Hotkey
        keys={keys}
        isApple={isApple}
        compact={compact}
        variant={variant}
        inverseTheme={inverseTheme}
        aria-label={label}
      />,
    )
  }
}
