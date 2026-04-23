type OutputResultValue = {
  type?: string
  value?: string
}

type OutputNodeLike = {
  group_params?: Array<{
    params?: Array<{
      key?: string
      value?: unknown
    }>
  }>
}

const isOutputResultValue = (value: unknown): value is OutputResultValue =>
  typeof value === 'object' && value !== null

export const getOutputInteractionType = (node?: OutputNodeLike): string => {
  if (!node?.group_params?.length) return ''

  for (const group of node.group_params) {
    const outputResultParam = group.params?.find(
      (param) => param.key === 'output_result'
    )
    if (!outputResultParam) continue

    if (!isOutputResultValue(outputResultParam.value)) return ''
    return outputResultParam.value.type ?? ''
  }

  return ''
}
