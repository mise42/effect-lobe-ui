export const samples = {
  Command: { children: '  pnpm add effect  \n', prefix: '$', language: 'bash', spotlight: true },
  Outlined: { children: 'const count = 42', variant: 'outlined', shadow: true },
  Borderless: { children: 'console.log("Hello")', variant: 'borderless', copyable: false },
  Plain: { children: '<strong>Hello & welcome</strong>', language: 'plaintext' },
  Scroll: {
    children: 'echo "This long line scrolls horizontally without moving the copy button"',
    language: 'sh',
  },
} as const
