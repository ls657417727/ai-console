import { useEffect, useMemo, useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import {
  scheduledTaskExecutionDetailGet,
  scheduledTaskExecutionListGet,
  type ScheduledTaskExecutionDetailResp,
  type ScheduledTaskExecutionListItem,
} from '@/servers'
import scriptIconCopy from '@/assets/imgs/math/subscription/script-icon-copy.png'
import scriptIconDownload from '@/assets/imgs/math/subscription/script-icon-download.png'
import scriptIconExpand from '@/assets/imgs/math/subscription/script-icon-expand.png'
import scriptIconRedoMain from '@/assets/imgs/math/subscription/script-icon-redo-main.png'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import BreadcrumbComp from '@/components/breadcrumb'
import {
  getScheduledTaskLogExecutionStatusDotClassName,
  getScheduledTaskLogExecutionStatusLabel,
} from './utils'

/**
 * 执行日志详情独立页面。
 */
export default function ScheduledTaskLogDetailPage() {
  const { activeSpace } = useAuth()
  const { toast } = useToast()
  const search = useSearch({
    from: '/_authenticated/math/subscription/log-detail/',
  })
  const [loading, setLoading] = useState(false)
  const [executionSummary, setExecutionSummary] = useState<ScheduledTaskExecutionListItem | null>(null)
  const [executionDetail, setExecutionDetail] = useState<ScheduledTaskExecutionDetailResp | null>(null)

  useEffect(() => {
    if (!activeSpace?.id || !search.taskId) {
      setExecutionSummary(null)
      setExecutionDetail(null)
      setLoading(false)
      return
    }

    let cancelled = false

    const loadExecutionDetail = async () => {
      setLoading(true)
      const listResponse = await scheduledTaskExecutionListGet({
        space_id: activeSpace.id,
        task_id: search.taskId,
        current: 1,
        size: 1,
      })
      if (cancelled || listResponse.error) {
        if (!cancelled) {
          setLoading(false)
        }
        return
      }
      const latestExecution = listResponse.data?.content?.[0]
      if (!latestExecution) {
        setExecutionSummary(null)
        setExecutionDetail(null)
        setLoading(false)
        return
      }
      setExecutionSummary(latestExecution)
      const detailResponse = await scheduledTaskExecutionDetailGet({
        space_id: activeSpace.id,
        task_id: search.taskId,
        execution_id: latestExecution.id,
      })
      if (!cancelled && !detailResponse.error) {
        setExecutionDetail(detailResponse.data || null)
      }
      if (!cancelled) {
        setLoading(false)
      }
    }

    void loadExecutionDetail()

    return () => {
      cancelled = true
    }
  }, [activeSpace?.id, search.taskId])

  const taskName = executionDetail?.taskName || executionSummary?.taskName || '-'
  const executionStatus = executionDetail?.status || executionSummary?.status || ''
  const cronExpression = executionDetail?.cronExpression || '-'
  const cronDescription = executionDetail?.cronExplanation || '-'
  const sessionParams = executionDetail?.querySnapshot?.displayTitle?.trim()
    || executionSummary?.displayTitle?.trim()
    || '-'
  const startedTime = executionDetail?.startedAt || executionSummary?.startedAt || '-'
  const interpretedTime = executionDetail?.finishedAt || executionSummary?.finishedAt || '-'
  const executionScript = executionDetail?.querySnapshot?.sqlText?.trim() || '-'
  const exceptionMessage = executionDetail?.errorMessage?.trim() || '-'

  const downloadFileName = useMemo(() => {
    return `${taskName || 'task-log'}.sql`
  }, [taskName])

  if (!search.taskId) {
    return (
      <div className='rounded-[8px] border border-[#E1E3EF] bg-white p-6 text-[14px] text-[#5F6873]'>
        未找到任务日志详情
      </div>
    )
  }

  return (
    <div className='w-full rounded-[8px] border border-[#E1E3EF] bg-[#FCFDFE] p-6'>
      <BreadcrumbComp
        showBack={true}
        backUrl={'/math/subscription?tab=SCHEDULED_TASK'}
        list={[
          { name: 'AI问数订阅', to: '/math/subscription' },
          { name: '定时任务', to: '/math/subscription?tab=SCHEDULED_TASK' },
          { name: '执行日志' },
          { name: '任务日志详情' },
        ]}
      />

      {loading ? (
        <div className='mt-6 text-[14px] text-[#5F6873]'>加载中...</div>
      ) : !executionSummary ? (
        <div className='mt-6 text-[14px] text-[#5F6873]'>暂无执行记录</div>
      ) : (
        <>
          <div className='mt-6 flex items-center gap-3'>
            <h3 className='text-[18px] leading-[26px] font-medium text-[#22262B]'>
              {taskName}
            </h3>
            <span className='inline-flex items-center gap-1 text-[14px] font-medium text-[#22262B]'>
              <span
                className={`size-[8px] rounded-full ${getScheduledTaskLogExecutionStatusDotClassName(executionStatus)}`}
              />
              {getScheduledTaskLogExecutionStatusLabel(executionStatus)}
            </span>
          </div>

          <div className='mt-2 grid grid-cols-3 gap-x-8 gap-y-2 text-[14px]'>
            <div className='flex items-start'>
              <span className='w-[110px] shrink-0 text-[#5F6873]'>
                Cron表达式：
              </span>
              <span className='text-[#22262B]'>{cronExpression}</span>
            </div>
            <div className='flex items-start'>
              <span className='w-[110px] shrink-0 text-[#5F6873]'>Cron解释：</span>
              <span className='text-[#22262B]'>{cronDescription}</span>
            </div>
            <div className='flex items-start'>
              <span className='w-[110px] shrink-0 text-[#5F6873]'>
                智能体名称：
              </span>
              <span className='text-[#22262B]'>-</span>
            </div>
            <div className='col-span-1 flex items-start'>
              <span className='w-[110px] shrink-0 text-[#5F6873]'>会话参数：</span>
              <span className='text-[#22262B]'>{sessionParams}</span>
            </div>
            <div className='flex items-start'>
              <span className='w-[110px] shrink-0 text-[#5F6873]'>开始时间：</span>
              <span className='text-[#22262B]'>{startedTime}</span>
            </div>
            <div className='flex items-start'>
              <span className='w-[110px] shrink-0 text-[#5F6873]'>解释时间：</span>
              <span className='text-[#22262B]'>{interpretedTime}</span>
            </div>
          </div>

          <div className='mt-4 space-y-4'>
            <div className='rounded-[8px] border border-[#E1E3EF] bg-white p-4'>
              <div className='mb-4 flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <span className='h-4 w-[3px] rounded bg-[#165DFF]' />
                  <p className='text-[16px] font-medium text-[#22262B]'>执行脚本</p>
                </div>
                <div className='flex items-center gap-2'>
                  <img
                    src={scriptIconCopy}
                    alt=''
                    className='h-[20px] w-[20px] cursor-pointer'
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(executionScript)
                        toast.success('复制成功')
                      } catch {
                        toast.error('复制失败')
                      }
                    }}
                  />
                  <img
                    src={scriptIconExpand}
                    alt=''
                    className='h-[20px] w-[20px] cursor-pointer'
                  />
                  <img
                    src={scriptIconDownload}
                    alt=''
                    className='h-[20px] w-[20px] cursor-pointer'
                    onClick={() => {
                      const blob = new Blob([executionScript], {
                        type: 'text/plain;charset=utf-8',
                      })
                      const url = URL.createObjectURL(blob)
                      const anchor = document.createElement('a')
                      anchor.href = url
                      anchor.download = downloadFileName
                      anchor.click()
                      URL.revokeObjectURL(url)
                    }}
                  />
                  <img
                    src={scriptIconRedoMain}
                    alt=''
                    className='h-[20px] w-[20px] cursor-pointer'
                  />
                </div>
              </div>
              <div className='relative overflow-hidden rounded-[8px] border-2 border-black bg-[linear-gradient(83deg,#090b0d_3.13%,#000_98.32%)] px-6 py-5'>
                <div className='pointer-events-none absolute top-[-320px] right-[-120px] h-[492.42px] w-[492.42px] rounded-[492.42px] bg-[#00A2FF] opacity-50 mix-blend-lighten blur-[100px]' />
                <div className='pointer-events-none absolute right-[6px] bottom-[6px] h-[115.919px] w-[115.919px] rotate-[120deg] rounded-[115.919px] bg-[#1EFFBF] opacity-20 mix-blend-lighten blur-[50px]' />
                <pre className='relative z-10 max-h-[360px] overflow-auto text-[14px] leading-7 break-words whitespace-pre-wrap text-[rgba(255,255,255,0.85)]'>
                  {executionScript}
                </pre>
              </div>
            </div>

            <div className='rounded-[8px] border border-[#E1E3EF] bg-white p-4'>
              <div className='mb-4 flex items-center gap-2'>
                <span className='h-4 w-[3px] rounded bg-[#165DFF]' />
                <p className='text-[16px] font-medium text-[#22262B]'>异常信息</p>
              </div>
              <div className='px-3 text-[14px] text-[#5F6873]'>
                {exceptionMessage}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
