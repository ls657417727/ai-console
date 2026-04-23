import type { ReactNode } from 'react'

export type GptVisReservedRenderParams = {
  language?: string
  content: string
}

/**
 * 预留给后续 `gpt-vis` 接入的桥接层。
 *
 * 当前阶段：
 * - 不引入 `gpt-vis` 依赖
 * - 不改变现有 markdown / echarts / mermaid / vis-* 渲染逻辑
 * - 仅在 markdown 渲染入口预留统一切换点
 *
 * 后续如果要接入 `gpt-vis`，优先在这里做：
 * 1. 依赖懒加载
 * 2. code block / custom tag 到 gpt-vis 组件的映射
 * 3. fallback 到现有 renderer 的策略
 */
export function tryRenderReservedGptVis({
  language,
  content,
}: GptVisReservedRenderParams): ReactNode | null {
  void language
  void content

  // TODO: future gpt-vis integration entry.
  // 当前返回 null，保持现有渲染链路完全不变。
  return null
}
