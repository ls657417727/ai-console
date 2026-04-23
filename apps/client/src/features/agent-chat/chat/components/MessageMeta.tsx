import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import SvgIcon from '@/components/common/svg-icon'
import MessageCollapsibleCard from '@/components/conversation/message-collapsible-card'
import type { MessageMetaProps } from './type'
import { buildMessageMetaText } from './utils'

/**
 * MessageMeta: 展示推理/思考细节信息。
 */
export default function MessageMeta({ thought, reasoning }: MessageMetaProps) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(true)
  const metaText = useMemo(
    () => buildMessageMetaText(thought, reasoning),
    [reasoning, thought]
  )

  useEffect(() => {
    setExpanded(true)
  }, [metaText])

  if (!metaText) return null

  return (
    <div className='mt-3'>
      <MessageCollapsibleCard
        icon={<SvgIcon name='deep-seek' className='flex items-center' size={20} />}
        title={t('page.workspace.message.deepThinking')}
        expanded={expanded}
        onToggle={() => setExpanded((prev) => !prev)}
        wrapperClassName='mb-0'
        bodyClassName='text-xs leading-6'
      >
        {metaText}
      </MessageCollapsibleCard>
    </div>
  )
}
