import { useEffect, useState } from 'react'
import { getKnowledgeDetailApi } from './api'

export const useKnowledgeDetails = (knowledgeIds: number[], spaceId?: number) => {
  const [details, setDetails] = useState<any[]>([])

  const fetchDetails = async (ids: number[]) => {
    if (!ids?.length) return
    try {
      const res = await getKnowledgeDetailApi(ids, spaceId)
      setDetails(res as any[])
    } catch (error) {
      console.error('获取知识库详情失败:', error)
      setDetails([])
    }
  }

  useEffect(() => {
    fetchDetails(knowledgeIds)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return [details, fetchDetails] as const
}
