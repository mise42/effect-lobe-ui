// Shared by the React reference and the native demo, so both draw the same messages.
const today = new Date()
today.setHours(9, 30, 15, 0)
export const time = today.getTime()

export const assistant = { avatar: '🤖', title: 'Atlas', backgroundColor: 'rgba(0,0,0,0.04)' }
export const user = { avatar: 'https://picsum.photos/seed/lobe-user/80', title: 'Mia' }

export const answer = `Here is the **plan** for tomorrow:

1. Leave at 07:30
2. Pick up the GPX file

\`\`\`ts
const pace = distance / hours
\`\`\``

export const question = 'Can you plan the hike for tomorrow?'

export const messages = [
  { id: 'q1', role: 'user', content: 'What is the trail length?', meta: user, createAt: time, updateAt: time },
  { id: 'a1', role: 'assistant', content: 'About **12 km** with 600 m of climbing.', meta: assistant, createAt: time, updateAt: time },
  { id: 'q2', role: 'user', content: question, meta: user, createAt: time, updateAt: time },
  { id: 'a2', role: 'assistant', content: answer, meta: assistant, createAt: time, updateAt: time },
] as const

export const fewShot = [
  { role: 'system', content: 'You are a trail guide.' },
  { role: 'user', content: 'Is it windy?' },
  { role: 'assistant', content: 'Gusts reach 40 km/h on the ridge.' },
] as const

export const tokens = [
  { value: 2000, maxValue: 10000 },
  { value: 7500, maxValue: 10000, mode: 'used' },
  { value: 10000, maxValue: 10000 },
] as const

export const errorText = { title: 'The model is overloaded', detail: 'Retry in a few seconds.' }
