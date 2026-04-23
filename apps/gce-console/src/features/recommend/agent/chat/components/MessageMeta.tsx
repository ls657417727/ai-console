import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { ToastIcon } from '@/components/bs-icons'
import { LoadIcon } from '@/components/bs-icons/loading'
import { cn } from '@/lib/utils'
import { useTranslation } from 'react-i18next'
import type { ChatSearchResultItem, MessageMetaOrderItem } from '../types'
import { CheckCircleIcon } from '@phosphor-icons/react'

type MessageMetaProps = {
  thought?: string
  reasoning?: string
  searchResults?: ChatSearchResultItem[]
  metaOrder?: MessageMetaOrderItem[]
  isEnd?: boolean
}

const ReasoningLog = ({ loading, msg = '' }: { loading: boolean; msg?: string }) => {
  const [open, setOpen] = useState(true)
  const { t } = useTranslation('flow')
  if (!msg) return null

  return (
    <div className="py-1">
      <div className="rounded-sm border border-black/5 dark:border-white/10">
        <div
          className="flex justify-between items-center px-4 py-2 cursor-pointer"
          onClick={() => setOpen(!open)}
        >
          {loading ? (
            <div className="flex items-center font-bold gap-2 text-sm">
              <LoadIcon className="text-primary duration-300" />
              <span>{t('chat.reasoning')}</span>
            </div>
          ) : (
            <div className="flex items-center font-bold gap-2 text-sm">
              <CheckCircleIcon size={18} color="#2b8604" weight="duotone" />
              <span>{t('chat.reasoned')}</span>
            </div>
          )}
          <ChevronDown className={open ? 'rotate-180' : undefined} />
        </div>
        <div
          className={cn(
            'bg-[#F5F6F8] dark:bg-[#313336] px-4 py-2 overflow-hidden text-sm',
            open ? 'h-auto' : 'h-0 p-0'
          )}
        >
          {msg.split('\n').map((line, index) => (
            <p className="text-md mb-1 text-muted-foreground" key={index}>
              {line}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}

const SearchResultLog = ({ results = [] }: { results?: ChatSearchResultItem[] }) => {
  const [open, setOpen] = useState(true)
  if (!results.length) return null

  return (
    <div className="py-1">
      <div className="rounded-sm border border-black/5 dark:border-white/10">
        <div
          className="flex justify-between items-center px-4 py-2 cursor-pointer"
          onClick={() => setOpen(!open)}
        >
          <div className="flex items-center font-bold gap-2 text-sm">
            <CheckCircleIcon size={18} color="#2b8604" weight="duotone" />
            <span>联网搜索结果</span>
          </div>
          <ChevronDown className={open ? 'rotate-180' : undefined} />
        </div>
        <div
          className={cn(
            'bg-[#F5F6F8] dark:bg-[#313336] px-4 py-2 overflow-hidden text-sm',
            open ? 'h-auto' : 'h-0 p-0'
          )}
        >
          <div className="space-y-2">
            {results.map((item, index) => (
              <div key={`${item.url || item.title || 'result'}-${index}`} className="rounded-sm border border-black/5 bg-white/60 p-2 dark:border-white/10 dark:bg-black/20">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[12px] font-medium text-[#2563EB] dark:text-[#93C5FD] hover:underline"
                >
                  {item.title || item.url || `结果 ${index + 1}`}
                </a>
                {item.site_name && (
                  <p className="mt-1 text-[11px] text-[#64748B] dark:text-white/60">{item.site_name}</p>
                )}
                {item.snippet && (
                  <p className="mt-1 whitespace-pre-wrap text-[11px] text-[#475569] dark:text-white/75">{item.snippet}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function MessageMeta({
  thought,
  reasoning,
  searchResults = [],
  metaOrder,
  isEnd = true,
}: MessageMetaProps) {
  const reasoningText = reasoning || thought || ''
  const hasReasoning = Boolean(reasoningText)
  const hasSearchResults = searchResults.length > 0
  const loading = !isEnd && Boolean(reasoning)

  if (!hasReasoning && !hasSearchResults) return null

  const renderOrder: MessageMetaOrderItem[] = []
  const seen = new Set<MessageMetaOrderItem>()
  for (const item of metaOrder || []) {
    if (item === 'reasoning' && !hasReasoning) continue
    if (item === 'searchResults' && !hasSearchResults) continue
    if (seen.has(item)) continue
    seen.add(item)
    renderOrder.push(item)
  }
  if (hasReasoning && !seen.has('reasoning')) {
    renderOrder.push('reasoning')
  }
  if (hasSearchResults && !seen.has('searchResults')) {
    renderOrder.push('searchResults')
  }

  return (
    <div className="mt-1">
      {renderOrder.map((item) => (
        item === 'reasoning'
          ? <ReasoningLog key="reasoning" loading={loading} msg={reasoningText} />
          : <SearchResultLog key="searchResults" results={searchResults} />
      ))}
    </div>
  )
}
