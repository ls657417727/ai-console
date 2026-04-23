import { Spinner } from '@gce/ui'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check } from 'lucide-react'
import SvgIcon from '@/components/common/svg-icon'
import MessageCollapsibleCard from '@/components/conversation/message-collapsible-card'
import type { MessageThinkingProps } from './type'

/**
 * MessageThinking: 渲染深度思考卡片，支持展开和收起。
 */
export default function MessageThinking({
  text,
  pending,
}: MessageThinkingProps) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(true)
  const content = (text || '').trim()
  useEffect(() => {
    setExpanded(true)
  }, [text])

  return (
    <MessageCollapsibleCard
      icon={<SvgIcon name='deep-seek' className='flex items-center' size={20} />}
      title={
        <div className='flex items-center gap-2'>
          {pending
            ? t('page.workspace.message.deepThinking1')
            : t('page.workspace.message.deepThinking')}
          {pending ? (
            <span className='inline-flex items-center gap-1 text-muted-foreground'>
              <Spinner className='size-4' />
            </span>
          ) : null}
        </div>
      }
      expanded={expanded}
      onToggle={() => setExpanded((prev) => !prev)}
      wrapperClassName='mb-0'
      bodyClassName='text-sm leading-6'
    >
      {content}
    </MessageCollapsibleCard>
  )
}
