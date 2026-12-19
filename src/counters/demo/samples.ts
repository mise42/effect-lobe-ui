export const decimal = (value: number) => value.toFixed(2)
export const durations = [
  { startTime: 0, endTime: 850 },
  { startTime: new Date(0), endTime: 12300 },
  { startTime: 0, endTime: 65000 },
  { startTime: 0, endTime: 3723000 },
  { startTime: '1970-01-01T00:00:00Z', endTime: 3723000, format: 'clock' },
  { startTime: 1, endTime: 0, format: (ms: number) => `${ms} ms` },
] as const
