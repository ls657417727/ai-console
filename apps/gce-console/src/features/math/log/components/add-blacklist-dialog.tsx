import { useEffect, useState } from 'react'
import { Button, Dialog, DialogContent } from '@gce/ui'
import { X } from 'lucide-react'
import { useAuth } from '@/context/auth-provider'
import { logsManageBlacklistAddByLogPost } from '@/servers'
import { useRequest } from '@/hooks/use-request'
import { useToast } from '@/hooks/use-toast'
import type { AddBlacklistDialogProps } from '../type'

const BLACKLIST_REASON_MAX_LENGTH = 200

/**
 * 加入黑名单弹窗，收集并校验加入原因。
 */
export function AddBlacklistDialog({
  open,
  logId,
  setOpen,
  onSuccess,
}: AddBlacklistDialogProps) {
  const { activeSpace } = useAuth()
  const { toast } = useToast()
  const [reason, setReason] = useState('')
  const [hasSubmitAttempted, setHasSubmitAttempted] = useState(false)
  const { getData: addBlacklistRequest, loading } = useRequest({
    api: logsManageBlacklistAddByLogPost,
    immediate: false,
  })

  const isReasonEmpty = reason.trim().length === 0
  const shouldShowError = hasSubmitAttempted && isReasonEmpty

  useEffect(() => {
    if (open) {
      return
    }
    setReason('')
    setHasSubmitAttempted(false)
  }, [open])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        close={false}
        className='w-[600px] max-w-[600px] overflow-hidden rounded-[12px] border-none p-0'
      >
        <div className='flex items-center justify-between bg-[linear-gradient(180deg,#EBF0FF_0%,#FFFFFF_100%)] px-6 py-6'>
          <h3 className='text-[20px] leading-none font-medium '>加入黑名单</h3>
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

        <div className='border-t border-[#E1E3EF] bg-white px-6 py-4'>
          <div className='mb-2 flex items-center text-[14px] leading-none'>
            <span className='text-[#F53F3F]'>*</span>
            <span className='text-[#22262B]'>加入原因：</span>
          </div>
          <div
            className={`flex h-[140px] flex-col gap-[10px] rounded-[4px] border bg-white px-2 py-[6px] ${
              shouldShowError ? 'border-[#F53F3F]' : 'border-[#E1E3EF]'
            }`}
          >
            <textarea
              value={reason}
              maxLength={BLACKLIST_REASON_MAX_LENGTH}
              placeholder='请输入加入原因'
              className='flex-1 resize-none border-none bg-transparent p-0 text-[14px] leading-none text-[#22262B] outline-none placeholder:text-[#999999]'
              onChange={(event) => {
                setReason(event.target.value)
                setHasSubmitAttempted(false)
              }}
            />
            <p className='text-right text-[14px] leading-none text-[#C0C7D1]'>
              {reason.length}/{BLACKLIST_REASON_MAX_LENGTH}
            </p>
          </div>
          {shouldShowError ? (
            <p className='mt-2 text-[12px] leading-none text-[#F53F3F]'>请填写加入原因</p>
          ) : null}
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
              type='button'
              disabled={loading}
              className='h-8 rounded-[4px] bg-[#165DFF] px-4 text-[14px] leading-none text-white hover:bg-[#0E42D2]'
              onClick={async () => {
                if (isReasonEmpty) {
                  setHasSubmitAttempted(true)
                  return
                }
                if (!activeSpace?.id || logId === undefined) {
                  return
                }

                try {
                  await addBlacklistRequest({
                    spaceId: activeSpace.id,
                    logId: logId,
                    banReason: reason.trim(),
                  })
                  toast.success('加入黑名单成功')
                  onSuccess?.()
                  setOpen(false)
                } catch {
                  return
                }
              }}
            >
              确定
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
