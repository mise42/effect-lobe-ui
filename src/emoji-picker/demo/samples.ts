export const customEmojis = [
  {
    id: 'shapes',
    name: 'Shapes',
    emojis: [
      {
        id: 'dot',
        name: 'Dot',
        keywords: ['violet'],
        skins: [
          {
            src: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"%3E%3Ccircle cx="12" cy="12" r="10" fill="blueviolet"/%3E%3C/svg%3E',
          },
        ],
      },
    ] as [{ id: string; name: string; keywords: string[]; skins: { src: string }[] }],
  },
]
