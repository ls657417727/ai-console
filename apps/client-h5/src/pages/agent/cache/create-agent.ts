import { spaceSpaceGetPersonSpaceGet } from "@/servers"
import type { AssistantInfoGenerateMobile } from "@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas"

export type CreateAgent = AssistantInfoGenerateMobile &
{
  spaceId: number;
  versionNo: string;
  status: number;
  privacy: number;
  releaseStatus:number;
}

type Key = keyof AssistantInfoGenerateMobile | 'spaceId'
const initData = () => {
  return {
    spaceId: 0,
    /** 助手ID */
    id: 0,
    /** 助手名称 */
    name: '',
    /** 助手描述 */
    description: '',
    /** 提示词 */
    prompt: '',
    /** 开场白 */
    guideWord: '',
    /** 引导问题 */
    guideQuestion: [],
    versionNo: '',
    /** 交互设置 */
    interactionConfig: {
      deepThinking: false,
      webSearch: false,
      fileUpload: false,
      multiTurn: false,
      voiceInput: false,
    },
    /** 助手图标 */
    logo: '',
    status: 1,
    privacy: 1,
    releaseStatus:6,
  }
}
const createAgent: Record<number, CreateAgent> = {

}

export function createAgentSetKey(id: number, key: Key, value: any) {
  if (!createAgent[id]) {
    createAgent[id] = initData()
  }
  // @ts-ignore
  createAgent[id][key] = value
}
export function createAgentGetKey(id: number, key: Key) {
  return createAgent[id][key] || null
}
export function createAgentClearKey(id: number, key: Key) {
  // createAgent[id][key] = undefined
  delete createAgent[id][key]
}
export function createAgentClear(id: number) {
  // if (!createAgent[id]) {
  //   createAgent[id] = initData()
  // }
  // Object.assign(createAgent[id], initData())
  delete createAgent[id]
}
export function createAgentSetValue(id: number, val: AssistantInfoGenerateMobile & { spaceId: number }) {
  if (!createAgent[id]) {
    createAgent[id] = initData()
  }
  Object.assign(createAgent[id], val)
}
export function createAgentGetValue(id: number) {
  return createAgent[id]
}
/**获取个人空间信息 */
export const getOwnSpaceInfo = async () => {
  const { error, data } = await spaceSpaceGetPersonSpaceGet()
  if (!error && data) {
    return data
  }
  return undefined
}

