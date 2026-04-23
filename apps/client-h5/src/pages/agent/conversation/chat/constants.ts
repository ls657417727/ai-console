export enum AppNumType {
  SKILL = 1,
  FLOW = 2,
  ASSISTANT = 3,
}

export const generateUUID = (length = 16) => {
  let d = Date.now()
  const uuid = ''.padStart(length, 'x').replace(/[xy]/g, (c) => {
    const r = (d + Math.random() * 16) % 16 | 0
    d = Math.floor(d / 16)
    return (c === 'x' ? r : (r & 0x7) | 0x8).toString(16)
  })
  return uuid
}


export const getMobileChatId = () => {
  return `viewMobile${generateUUID(16)}`
}
