import { Button } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { FlagIcon } from '@/components/bs-icons'
import BaseMessageButtons from '@/components/message/message-buttons'

type MessageButtonsProps = {
  debug?: boolean
  mark?: boolean
  id: number | string | null | undefined
  onCopy?: () => void
  data?: number | boolean
  onUnlike?: (id: number | string | null | undefined) => void
  onMarkClick?: () => void
  version?: string
}

export default function MessageButtons({
  debug,
  mark = false,
  id,
  onCopy,
  data,
  onUnlike,
  onMarkClick,
  version,
}: MessageButtonsProps) {
  const { t } = useTranslation('flow')

  if (debug || version !== 'v2') {
    return mark ? (
      <Button className="h-6 text-xs group-hover:opacity-100 opacity-0" onClick={onMarkClick}>
        <FlagIcon className="size-3" />
        <span>{t('markSimilarQuestion')}</span>
      </Button>
    ) : null
  }

  return (
    <BaseMessageButtons id={id} onCopy={onCopy} data={data} onUnlike={onUnlike}>
      {mark && (
        <Button className="h-6 text-xs group-hover:opacity-100 opacity-0" onClick={onMarkClick}>
          <FlagIcon className="size-3" />
          <span>{t('markSimilarQuestion')}</span>
        </Button>
      )}
    </BaseMessageButtons>
  )
}
