import Card from "@/components/common/card"
import { cn, formatDate } from "@/lib/utils"
import './index.scss'
import { useTranslation } from "react-i18next"
import TeamSpaceCardPng1 from '@/assets/imgs/team-space-card1.png'
import TeamSpaceCardPng from '@/assets/imgs/team-space-card.png'
import AuthButton from "@/components/common/auth-button"
interface Props<T> {
  target: T;
  /**显示按钮 */
  showButton?: boolean;
  /**按钮文本 */
  showButtonText?: string;
  /**按钮点击事件 */
  onButtonClick?: (target: T) => void
}

export const TeamSpaceCard = <T extends Record<string, any>>({ target, showButton = true, showButtonText = '', onButtonClick = () => { } }: Props<T>) => {
  const { t } = useTranslation()
  return <Card contentClass="p-0" className="p-4! bg-team-space-card relative bg w-full  border-none  rounded-[12px] shadow-none flex flex-col">
    <div className="relative z-2 flex flex-col gap-2 w-3/5">
      <div className="font-[500] text-base">{target.groupName || target.name}</div>
      <div className="flex text-xs mb-2 gap-4">
        <div className="mr-5">{t('page.space.personnel')} <span className="font-[500]">{target.userCount}</span></div>
        <div>{t('page.space.application')}<span className="font-[500]">{target.applicationCount}</span></div>
      </div>
      <div className="min-h-[32px] text-xs w-full line-clamp-2 mb-4 text-text-regular">
        {target.remark || t('common.noData')}
      </div>
    </div>
    <div className="relative z-2 flex items-center justify-between">
      <span className="text-xs text-[#999]">{t('common.createTimeBy')} {formatDate(target.createdTime)}</span>
      {showButton && <AuthButton code={['system:teamSpace:enterSpace']}>

        <button
          onClick={() => { onButtonClick(target) }}
          className="button-enter text-white"
        >
          {showButtonText || t('page.space.enterSpace')}
        </button>
      </AuthButton>}

    </div>
    <div className={cn("h-full overflow-hidden w-1/2 absolute right-0 top-0 rounded-[12px]", ``)}>
      <img className="w-full object-cover" src={TeamSpaceCardPng1}></img>
      <img className="object-cover absolute right-1 top-1" src={TeamSpaceCardPng}></img>
    </div>
  </Card>
}
