import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import { House, Library } from 'lucide-react'
import {
  AuthLayout,
  AuthThemeSwitch,
  ConsoleShell,
  ConsoleNav,
  ConsoleBrand,
  type AuthThemeMode,
} from '@lobehub/ui/dashboard'
import { auth, loading, initial, library, other, home, intro, theme } from './sample'

function Demo() {
  const [pathname, navigate] = useState(initial)
  const [value, setValue] = useState<AuthThemeMode>('auto')
  const tools = (
    <AuthThemeSwitch
      value={value}
      onChange={(v) => {
        theme(v)
        setValue(v)
      }}
    />
  )
  const field = <input aria-label="Display name" placeholder="Display name" />
  if (auth)
    return (
      <AuthLayout
        {...intro}
        tools={tools}
        background="grid"
        variant="elevated"
        aside={<div className="art">Make it yours.</div>}
      >
        {field}
      </AuthLayout>
    )
  return (
    <ConsoleShell
      loading={loading}
      tools={tools}
      breadcrumb={pathname}
      footer="◉  Profile"
      brand={
        <ConsoleBrand
          logo="◈"
          title="Studio"
          renderLink={(props) => (
            <a
              {...props}
              onClick={(e) => {
                e.preventDefault()
                props.onClick()
                navigate(props.href)
              }}
            />
          )}
        />
      }
      navigation={
        <ConsoleNav
          pathname={pathname}
          defaultExpanded="active"
          onNavigate={navigate}
          items={[{ ...home, icon: House }]}
          groups={[{ ...library, icon: Library }, other]}
        />
      }
    >
      <h2>Workspace</h2>
      {field}
    </ConsoleShell>
  )
}
export function render() {
  createRoot(document.querySelector('#reference')!).render(
    <MotionProvider motion={motion}>
      <Demo />
    </MotionProvider>,
  )
}
