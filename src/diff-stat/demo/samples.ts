export const samples = {
  Counts: { additions: 12 },
  Added: { kind: 'added', additions: 26, hideZero: true },
  Deleted: { kind: 'deleted', deletions: 9, hideZero: true },
  Modified: {
    kind: 'modified',
    additions: 128,
    deletions: 43,
    classNames: { kind: 'dot', additions: 'plus', deletions: 'minus' },
  },
  Renamed: { kind: 'renamed' },
  Empty: {},
} as const
