import type React from 'react'
import { useTranslation } from 'react-i18next'
import SvgIcon from '@/components/common/svg-icon'
import { cn } from '@/lib/utils'
import TooltipComp from '../common/tooltip'

type BtnType = 'copy' | 'like' | 'unLike' | 'create'

interface MessageIconProps {
  className?: string
  type: BtnType
  onClick?: React.MouseEventHandler<SVGSVGElement>
}

const ICON_NAME_MAP: Record<BtnType, string> = {
  copy: 'copy',
  create: 'rebuild',
  like: 'like',
  unLike: 'unlike',
}

const MessageIcon: React.FC<MessageIconProps> = ({
  className = '',
  type,
  onClick,
}) => {
  const { t } = useTranslation()
  const iconTitleMap: Record<BtnType, string> = {
    copy: t('page.workspace.message.actions.copy'),
    create: t('page.workspace.message.actions.regenerate'),
    like: t('page.workspace.message.actions.like'),
    unLike: t('page.workspace.message.actions.dislike'),
  }

  return (
    <TooltipComp content={iconTitleMap[type]}>
      <SvgIcon
        name={ICON_NAME_MAP[type]}
        size={20}
        className={cn(
          'cursor-pointer transition text-text-regular hover:text-primary',
          className
        )}
        onClick={(e) => {
          // 阻止冒泡
          e.stopPropagation()
          onClick?.(e);
        }}
      />
    </TooltipComp>
    // <span title={iconTitleMap[type]}>
    //   <SvgIcon
    //     name={ICON_NAME_MAP[type]}
    //     size={20}
    //     className={cn(
    //       'cursor-pointer transition text-gray-400 hover:text-gray-500',
    //       className
    //     )}
    //     onClick={(e) => {
    //       // 阻止冒泡
    //       e.stopPropagation()
    //       onClick?.(e);
    //     }}
    //   />
    // </span>
  )
}

export default MessageIcon
