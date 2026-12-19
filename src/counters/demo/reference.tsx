import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import AnimatedNumber from '@lobehub/ui/es/AnimatedNumber/index'
import ElapsedTime from '@lobehub/ui/es/ElapsedTime/index'
import Button from '@lobehub/ui/es/Button/index'
import { decimal, durations } from './samples'

function Numbers() {
  const [small, setSmall] = useState(true)
  const value = small ? 1200 : 4800.5
  return (
    <div className="samples">
      <span>
        <AnimatedNumber value={value} />
      </span>
      <span>
        <AnimatedNumber value={value} formatter={decimal} />
      </span>
      <Button onClick={() => setSmall(!small)}>{small ? 'Increase' : 'Decrease'}</Button>
    </div>
  )
}
function Timer() {
  const [running, setRunning] = useState(true)
  return (
    <div className="samples">
      <ElapsedTime running={running} />
      <Button onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Resume'}</Button>
    </div>
  )
}
for (const [name, Sample] of Object.entries({ AnimatedNumber: Numbers, ElapsedTime: Timer })) {
  createRoot(document.querySelector(`#${name} .reference`)!).render(
    <MotionProvider motion={motion}>
      <Sample />
    </MotionProvider>,
  )
}
createRoot(document.querySelector('#Finished .reference')!).render(
  <div className="samples">
    {durations.map((props, i) => (
      <ElapsedTime key={i} {...props} />
    ))}
  </div>,
)
