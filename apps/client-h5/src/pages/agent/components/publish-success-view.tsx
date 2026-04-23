import { Button } from "@/components/ui/button"
import createSuccessCoverImage from "@/assets/imgs/agent/create-success-cover-image.png"
import agentSquareLogo from '@/assets/imgs/agentSquare/agentSquareLogo.png'
import { cn } from "@/lib/utils"
type PublishSuccessViewProps = {
  agentName: string
  avatarUrl?: string
  privacy: 1 | 2
  onStartChat: () => void
  arrovalStatus?:number| null
}

export default function PublishSuccessView({
  agentName,
  avatarUrl,
  privacy,
  arrovalStatus=1,
  onStartChat,
}: PublishSuccessViewProps) {
  const isPublic = privacy === 1
  return <div className={cn('relative h-svh flex flex-col bg-[linear-gradient(180deg,#f5f6fc_0%,#eef1f8_100%)]', '')}>
    <div className='relative overflow-hidden px-4 pt-[calc(var(--mobile-header-offset,0px)+1rem)] pb-2'>
      <img
        alt=''
        className='pointer-events-none absolute top-0 right-0 h-[120px] w-[120px] opacity-95'
        src={agentSquareLogo}
      />
    </div>
    <div className='relative pb-[46px] flex-1 flex flex-col  rounded-t-[32px] bg-white px-4 pt-4  shadow-[0_-18px_48px_rgba(15,23,42,0.05)]'>
      <div className="relative mx-auto h-full flex flex-1 gap-3 max-w-[475px] flex-col items-center">
        {isPublic ? (
          <div className="text-center">
            <div className="text-center text-[18px] font-[600]">智能体发布中</div>
            <div className="text-center text-sm text-text-regular mt-2">
              智能体发布正在审核中，你可以私密模式体验效果。
            </div>
          </div>
        ) :
          <div>
            <div className="text-center text-[18px] font-[600]">智能体创建成功</div>
            <div className="text-center text-sm text-text-regular mt-2">赶紧试试吧~</div>
          </div>}
        {/* className={isPublic ? "mt-[72px]" : "mt-[120px]"} */}
        <div className="flex-1">
          <div className="relative">
            <div className="h-[160px] mt-6 w-[160px] mx-auto overflow-hidden rounded-full bg-background shadow-[0_8px_24px_rgba(22,93,255,0.08)]">
              <img
                src={avatarUrl || createSuccessCoverImage}
                alt=""
                className="size-full object-cover"
              />
            </div>
          </div>

          <div className="mt-4 text-center text-base font-[600] text-text-primary">
            {agentName}
          </div>
        </div>

        <Button
          type="button"
          variant={'default'}
          className="mt-auto h-12 w-full rounded-[60px]  text-base "
          onClick={onStartChat}
        >
          开始聊天
        </Button>
      </div>
    </div>

  </div>
}
