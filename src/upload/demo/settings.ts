export const settings = {
  accept: '.txt, image/*, application/json',
  maxCount: 2,
  async beforeUpload(file: File) {
    if (!file.size) return false
    if (file.type === 'application/json') JSON.parse(await file.text())
  },
}

export const namesOf = (files: readonly File[]) => files.map((f) => f.name).join(', ')
