// Shared by the React reference and the native demo, so both draw the same steps.
export const reasoning = `The user wants a hike plan for tomorrow. I should check the trail conditions first.

Then compare the **north** and **south** trails and pick the one that is open`

export const reasoningDone = `The user wants a hike plan for tomorrow. I should check the trail conditions first.

The north trail is open and the south trail is closed, so I will plan the north trail.`

export const searchArgs = JSON.stringify({ query: 'trail conditions north ridge', region: 'north', date: 'tomorrow' })
export const searchResult = JSON.stringify({ north: 'open', south: 'closed', updated: '07:00' })
export const shellArgs = JSON.stringify({ command: 'gpx export --trail north --out plan.gpx', timeout: 30 })
export const readArgs = JSON.stringify({ file_path: '/home/mia/trips/2026/plan.md' })
// Cut off mid-value, as the model streams it.
export const streamingArgs = '{"url": "https://weather.example.org/north", "units": "met'
export const errorText = 'Request failed with status 503: the forecast service is unavailable'
export const rejectedReason = 'Use the cached forecast instead'
