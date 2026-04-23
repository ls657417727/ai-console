import { useEffect, useState } from 'react'
import { Button, Dialog, DialogContent, Input } from '@gce/ui'
import { X } from 'lucide-react'
import { useAuth } from '@/context/auth-provider'
import { useRequest } from '@/hooks/use-request'
import { useToast } from '@/hooks/use-toast'
import { scheduledTaskCreatePost } from '@/servers'
import type {
  MathLogDetailSubscriptionSelection,
  SaveScheduledTaskDialogProps,
  SaveScheduledTaskFormState,
} from '../../type'
import { CronExpressionDialog } from './cron-expression-dialog'
import { ModifySubscriptionDialog } from './modify-subscription-dialog'
import {
  getDefaultMathLogDetailSubscriptionSelection,
  getMathLogDetailSubscriptionSelectionCount,
  getMathLogDetailSessionParams,
  getScheduledTaskCronDescription,
  getScheduledTaskDialogInitialFormState,
} from '../utils'

/**
 * 存为定时任务弹窗，收集任务名称与 Cron 表达式。
 */
export function SaveScheduledTaskDialog({
  open,
  detail,
  target,
  setOpen,
}: SaveScheduledTaskDialogProps) {
  const { activeSpace } = useAuth()
  const { toast } = useToast()
  const { getData: createScheduledTaskRequest, loading } = useRequest({
    api: scheduledTaskCreatePost,
    immediate: false,
  })
  const [formState, setFormState] = useState<SaveScheduledTaskFormState>(() =>
    getScheduledTaskDialogInitialFormState()
  )
  const [isCronExpressionDialogOpen, setIsCronExpressionDialogOpen] = useState(false)
  const [isModifySubscriptionDialogOpen, setIsModifySubscriptionDialogOpen] = useState(false)
  const [subscriptionSelection, setSubscriptionSelection] =
    useState<MathLogDetailSubscriptionSelection>(() =>
      getDefaultMathLogDetailSubscriptionSelection()
    )
  const [hasSubmitAttempted, setHasSubmitAttempted] = useState(false)

  const isTaskNameEmpty = formState.taskName.trim().length === 0
  const isCronExpressionEmpty = formState.cronExpression.trim().length === 0
  const shouldShowTaskNameError = hasSubmitAttempted && isTaskNameEmpty
  const shouldShowCronExpressionError = hasSubmitAttempted && isCronExpressionEmpty
  const sessionParams = target?.questionText || getMathLogDetailSessionParams(detail)
  const subscriptionSelectionCount =
    getMathLogDetailSubscriptionSelectionCount(subscriptionSelection)

  useEffect(() => {
    setFormState(getScheduledTaskDialogInitialFormState())
    setIsCronExpressionDialogOpen(false)
    setSubscriptionSelection(getDefaultMathLogDetailSubscriptionSelection())
    setIsModifySubscriptionDialogOpen(false)
    setHasSubmitAttempted(false)
  }, [detail.id, open, target?.messageId])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        close={false}
        className='w-[600px] max-w-[600px] overflow-hidden rounded-[12px] border-none p-0'
      >
        <div className='flex items-center justify-between bg-[linear-gradient(180deg,#EBF0FF_0%,#FFFFFF_100%)] px-6 py-6'>
          <h3 className='text-[20px] leading-none font-medium text-[#22262B]'>存为定时任务</h3>
          <Button
            variant='ghost'
            className='h-6 w-6 p-0 text-[#999999] hover:bg-transparent hover:text-[#5F6873]'
            onClick={() => {
              setOpen(false)
            }}
          >
            <X className='h-4 w-4' />
          </Button>
        </div>

        <div className='border-t border-[#E1E3EF] bg-white px-6 py-6'>
          <div className='flex flex-col gap-6'>
            <div className='flex flex-col gap-4'>
              <div className='flex flex-col gap-2'>
                <div className='flex items-center text-[14px] leading-none'>
                  <span className='text-[#F53F3F]'>*</span>
                  <span className='text-[#22262B]'>任务名称：</span>
                </div>
                <Input
                  value={formState.taskName}
                  placeholder='请输入'
                  className={`h-8 border-[#E1E3EF] px-2 text-[14px] text-[#22262B] placeholder:text-[#999999] ${
                    shouldShowTaskNameError ? 'border-[#F53F3F]' : ''
                  }`}
                  onChange={(event) => {
                    const nextTaskName = event.target.value
                    setFormState((previousState) => ({
                      ...previousState,
                      taskName: nextTaskName,
                    }))
                    setHasSubmitAttempted(false)
                  }}
                />
                {shouldShowTaskNameError ? (
                  <p className='text-[12px] leading-none text-[#F53F3F]'>请填写任务名称</p>
                ) : null}
              </div>

              <div className='flex flex-col gap-2'>
                <div className='flex items-center text-[14px] leading-none'>
                  <span className='text-[#F53F3F]'>*</span>
                  <span className='text-[#22262B]'>Cron表达式：</span>
                </div>
                <div className='relative'>
                  <Input
                    value={formState.cronExpression}
                    placeholder='请输入'
                    className={`h-8 border-[#E1E3EF] px-2 pr-[76px] text-[14px] text-[#22262B] placeholder:text-[#999999] ${
                      shouldShowCronExpressionError ? 'border-[#F53F3F]' : ''
                    }`}
                    onChange={(event) => {
                      const nextCronExpression = event.target.value
                      setFormState((previousState) => ({
                        ...previousState,
                        cronExpression: nextCronExpression,
                        cronDescription: getScheduledTaskCronDescription(nextCronExpression),
                      }))
                      setHasSubmitAttempted(false)
                    }}
                  />
                  <Button
                    type='button'
                    className='absolute top-[3px] right-[3px] h-[26px] rounded-[4px] bg-[#E5EDFA] px-4 text-[14px] font-medium text-[#165DFF] hover:bg-[#D9E7FF]'
                    onClick={() => {
                      setIsCronExpressionDialogOpen(true)
                    }}
                  >
                    生成
                  </Button>
                </div>
                {shouldShowCronExpressionError ? (
                  <p className='text-[12px] leading-none text-[#F53F3F]'>
                    请填写 Cron 表达式
                  </p>
                ) : null}
              </div>

              <div className='flex flex-col gap-2'>
                <div className='text-[14px] leading-none text-[#22262B]'>Cron解释</div>
                <Input
                  value={formState.cronDescription}
                  readOnly
                  placeholder='请输入'
                  className='h-8 border-[#E1E3EF] px-2 text-[14px] text-[#22262B] placeholder:text-[#999999]'
                />
              </div>
            </div>

            <div className='flex flex-col gap-2 text-[14px] leading-[20px]'>
              <div className='flex items-start'>
                <span className='w-[120px] shrink-0 text-[#5F6873]'>智能体名称：</span>
                <span className='flex-1 text-[#22262B]'>
                  {detail.agentName?.trim() || detail.agentId}
                </span>
              </div>
              <div className='flex items-start'>
                <span className='w-[120px] shrink-0 text-[#5F6873]'>会话参数：</span>
                <span className='flex-1 text-[#22262B]'>
                  {sessionParams}
                </span>
              </div>
              <div className='flex items-start'>
                <span className='w-[120px] shrink-0 text-[#5F6873]'>可订阅范围：</span>
                <div className='flex flex-1 items-center gap-3'>
                  {subscriptionSelectionCount > 0 ? (
                    <span className='text-[#5F6873]'>已选 {subscriptionSelectionCount} 项</span>
                  ) : null}
                  <button
                    type='button'
                    className='p-0 text-[14px] leading-[20px] text-[#165DFF]'
                    onClick={() => {
                      setIsModifySubscriptionDialogOpen(true)
                    }}
                  >
                    修改
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className='border-t border-[#E1E3EF] bg-white px-6 py-4'>
          <div className='flex items-center justify-end gap-2'>
            <Button
              variant='outline'
              className='h-8 rounded-[4px] border-[#E1E3EF] px-4 text-[14px] leading-none text-[#22262B] hover:bg-white'
              onClick={() => {
                setOpen(false)
              }}
            >
              取消
            </Button>
            <Button
              disabled={loading}
              type='button'
              className='h-8 rounded-[4px] bg-[#165DFF] px-4 text-[14px] leading-none text-white hover:bg-[#0E42D2]'
              onClick={async () => {
                if (isTaskNameEmpty || isCronExpressionEmpty) {
                  setHasSubmitAttempted(true)
                  return
                }
                const currentSpaceId = activeSpace?.id || detail.spaceId
                if (!currentSpaceId) {
                  toast.error('未获取到空间信息，暂无法保存')
                  return
                }
                const chatMessageId = detail.taskCreateInfo?.chatMessageId
                if (typeof chatMessageId !== 'number' || chatMessageId <= 0) {
                  toast.error('未获取到有效的消息ID，暂无法保存为定时任务')
                  return
                }

                try {
                  await createScheduledTaskRequest({
                    spaceId: currentSpaceId,
                    taskName: formState.taskName.trim(),
                    cronExpression: formState.cronExpression.trim(),
                    status: 1,
                    chatMessageId,
                    subscriptionScope: {
                      users: [...subscriptionSelection.orgUserIds],
                      orgs: [...subscriptionSelection.orgIds],
                      tags: [...subscriptionSelection.labelIds],
                    },
                  })
                  toast.success('存为定时任务成功')
                  setOpen(false)
                } catch {
                  toast.error('存为定时任务失败')
                }
              }}
            >
              确定
            </Button>
          </div>
        </div>
      </DialogContent>

      <ModifySubscriptionDialog
        open={isModifySubscriptionDialogOpen}
        selection={subscriptionSelection}
        setOpen={setIsModifySubscriptionDialogOpen}
        onConfirm={(nextSelection) => {
          setSubscriptionSelection(nextSelection)
        }}
      />

      <CronExpressionDialog
        open={isCronExpressionDialogOpen}
        setOpen={setIsCronExpressionDialogOpen}
        onConfirm={({ cronExpression, cronDescription }) => {
          setFormState((previousState) => ({
            ...previousState,
            cronExpression,
            cronDescription,
          }))
          setHasSubmitAttempted(false)
        }}
      />
    </Dialog>
  )
}
