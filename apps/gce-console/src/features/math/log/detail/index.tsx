import { useCallback, useEffect, useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import {
  logsManageLogDetailGet,
  logsManageLogSqlsGet,
  type AISQLLogSQLItem,
} from '@/servers'
import icon from '@/assets/knowledge/icon.png'
import warningIcon from '@/assets/knowledge/semi-icons-alert_triangle.png'
import { useAuth } from '@/context/auth-provider'
import { useRequest } from '@/hooks/use-request'
import BreadcrumbComp from '@/components/breadcrumb'
import Loading from '@/components/common/loading'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import type {
  MathLogDetailApiData,
  MathLogDetailScheduledTaskTarget,
} from '../type'
import {
  getMathLogFeedbackText,
  getMathLogResultStatusDotClassName,
  getMathLogResultStatusLabel,
} from '../utils'
import MathLogMessage from './components/message'
import { SaveScheduledTaskDialog } from './components/save-scheduled-task-dialog'
import { WarningRecordDialog } from './components/warning-record-dialog'
import { buildMathLogDetailConversationModules } from './message-adapter'
import {
  getMathLogDetailScheduledTaskTarget,
  getMathLogDetailTargetMessageId,
  getMathLogDetailSourceLabel,
} from './utils'

/**
 * AI 问数日志详情页面。
 */
export default function MathLogDetailPage() {
  const { activeSpace } = useAuth()
  const search = useSearch({ from: '/_authenticated/math/log/detail/' })
  const [saveScheduledTaskTarget, setSaveScheduledTaskTarget] =
    useState<MathLogDetailScheduledTaskTarget | null>(null)
  const [isWarningRecordDialogOpen, setIsWarningRecordDialogOpen] =
    useState(false)
  const [warningRecords, setWarningRecords] = useState<AISQLLogSQLItem[]>([])
  const fetchDetailApi = useCallback(
    (params: { space_id: number }) => {
      return logsManageLogDetailGet({ log_id: search.recordId!, ...params })
    },
    [search.recordId]
  )
  const {
    data: rawDetailResponse,
    loading,
    getData,
    changeData,
  } = useRequest({
    api: fetchDetailApi,
    immediate: false,
  })
  const [hasRequested, setHasRequested] = useState(false)
  const shouldRequestDetail = Boolean(activeSpace?.id && search.recordId !== undefined)
  const detailResponse = rawDetailResponse as MathLogDetailApiData | null
  const chatHistory = detailResponse?.chatHistory ?? []
  const conversationModules = buildMathLogDetailConversationModules(chatHistory)
  const sessionName = detailResponse?.sessionName?.trim() || '-'
  const operatorDisplayName =
    detailResponse?.name?.trim() || detailResponse?.username?.trim() || '-'
  const operatorId = detailResponse?.sourceUserId?.trim() || '-'
  const userQuestion = detailResponse?.question?.trim() || '-'
  const agentName = detailResponse?.agentName?.trim() || '-'
  const feedbackText = getMathLogFeedbackText(
    detailResponse?.liked,
    detailResponse?.remark
  )
  const resultStatusLabel = detailResponse
    ? getMathLogResultStatusLabel(detailResponse.resultStatus)
    : '-'
  const resultStatusDisplayText = detailResponse?.failReason?.trim() || resultStatusLabel
  const riskRuleNames = detailResponse?.riskRuleNames ?? []
  const riskCodes = detailResponse?.risk ?? []
  const riskWarningTags = Array.from(
    new Set(
      [
        ...(riskRuleNames.length > 0 ? riskRuleNames : riskCodes),
      ]
        .map((item) => item.trim())
        .filter((item): item is string => Boolean(item))
    )
  )
  const resultStatusDotClassName = detailResponse
    ? getMathLogResultStatusDotClassName(detailResponse.resultStatus)
    : 'bg-[#D9D9D9]'
  const targetMessageId = getMathLogDetailTargetMessageId(
    chatHistory,
    detailResponse?.messageId
  )

  useEffect(() => {
    if (warningRecords.length === 0) {
      setIsWarningRecordDialogOpen(false)
    }
  }, [warningRecords.length])

  useEffect(() => {
    const sessionId = detailResponse?.sessionId
    const messageId = detailResponse?.messageId
    if (!activeSpace?.id || !sessionId || !messageId) {
      setWarningRecords([])
      return
    }

    let cancelled = false

    /**
     * 预警列表使用 logs_manage/log/sqls 接口：
     * - 按会话+消息获取 SQL 列表；
     * - 仅展示 hasRisk===1 的 SQL 记录；
     * - 直接使用后端返回结构，不做二次转换。
     */
    const loadWarningRecords = async () => {
      const { error, data } = await logsManageLogSqlsGet({
        space_id: activeSpace.id,
        session_id: sessionId,
        message_id: messageId,
      })
      if (cancelled || error) {
        if (!cancelled) {
          setWarningRecords([])
        }
        return
      }

      const nextWarningRecords = (data?.sqlList || []).filter(
        (item) => item.hasRisk === 1
      )

      if (!cancelled) {
        setWarningRecords(nextWarningRecords)
      }
    }

    void loadWarningRecords()

    return () => {
      cancelled = true
    }
  }, [activeSpace?.id, detailResponse?.messageId, detailResponse?.sessionId])

  useEffect(() => {
    if (!shouldRequestDetail || !activeSpace?.id) {
      setHasRequested(false)
      changeData(undefined)
      setWarningRecords([])
      return
    }

    setHasRequested(true)
    changeData(undefined)
    getData({
      space_id: activeSpace.id,
    })
  }, [activeSpace?.id, search.recordId, shouldRequestDetail])

  if (!activeSpace) {
    return <SelectSpacePlaceholder />
  }

  if (shouldRequestDetail && (loading || !hasRequested)) {
    return (
      <div className='border-border bg-background relative h-[500px] rounded-[8px] border p-6'>
        <Loading loading />
      </div>
    )
  }

  if (!detailResponse) {
    return (
      <div className='border-border bg-container w-full rounded-[8px] border p-6'>
        <BreadcrumbComp
          showBack={true}
          list={[
            { name: 'AI问数日志', to: '/math/log' },
            { name: getMathLogDetailSourceLabel(search.sourceType) },
            { name: '查看会话详情' },
          ]}
        />
        <div className='border-border bg-background text-text-regular mt-6 rounded-[8px] border px-4 py-6 text-[14px]'>
          未找到会话详情
        </div>
      </div>
    )
  }

  return (
    <div className='border-border bg-container w-full rounded-[8px] border p-6'>
      <BreadcrumbComp
        showBack={true}
        list={[
          { name: 'AI问数日志', to: '/math/log' },
          { name: '查看会话详情' },
        ]}
      />

      <div className='mt-6 flex min-w-0 items-center gap-2'>
        <img src={icon} alt='' className='h-[32px] w-[32px]' />
        <h3 className='text-text-primary truncate text-[18px] leading-[1] font-medium'>
          {sessionName}
        </h3>
      </div>
      {warningRecords.length > 0 ? (
        <div className='my-[16px] flex w-full items-center gap-2 rounded-[6px] bg-[#FFF7E8] px-3 py-2 text-[14px] leading-none'>
          <img src={warningIcon} className='w-[20px]' alt='' />
          <span>当前会话存在{warningRecords.length}条预警记录，点击</span>
          <span
            className='cursor-pointer text-[#FF7D00]'
            onClick={() => {
              setIsWarningRecordDialogOpen(true)
            }}
          >
            查看详情
          </span>
        </div>
      ) : null}
      <div className='text-text-regular mt-4 space-y-2 text-[14px] leading-5'>
        <div className='grid grid-cols-1 gap-x-2 gap-y-2 md:grid-cols-2 xl:grid-cols-3'>
          <div className='flex min-w-0 items-center'>
            <span className='w-[120px] shrink-0'>操作人员：</span>
            <span className='text-text-primary min-w-0 truncate'>
              {operatorDisplayName}
            </span>
          </div>
          <div className='flex min-w-0 items-center'>
            <span className='w-[120px] shrink-0'>操作人员编号：</span>
            <span className='text-text-primary min-w-0 truncate'>
              {operatorId}
            </span>
          </div>
          <div className='flex min-w-0 items-center'>
            <span className='w-[120px] shrink-0'>智能体名称：</span>
            <span className='text-text-primary min-w-0 truncate'>
              {agentName}
            </span>
          </div>
        </div>

        <div className='grid grid-cols-1 gap-x-2 gap-y-2 md:grid-cols-2 xl:grid-cols-3'>
          <div className='flex min-w-0 items-center'>
            <span className='w-[120px] shrink-0'>用户问题：</span>
            <span className='text-text-primary min-w-0 truncate'>
              {userQuestion}
            </span>
          </div>
          <div className='flex min-w-0 items-center'>
            <span className='w-[120px] shrink-0'>风险预警：</span>
            {riskWarningTags.length > 0 ? (
              <div className='flex min-w-0 flex-wrap gap-1'>
                {riskWarningTags.map((tag) => (
                  <span
                    key={tag}
                    className='inline-flex items-center rounded-[4px] border border-[#FF7D00] bg-[rgba(250,173,20,0.1)] px-2 py-[1px] text-[13px] text-[#FF7D00]'
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : (
              <span className='text-text-primary min-w-0 truncate'>-</span>
            )}
          </div>
          <div className='flex min-w-0 items-center'>
            <span className='w-[120px] shrink-0'>结果/状态：</span>
            <span className='text-text-primary inline-flex min-w-0 items-center gap-2'>
              <span
                className={`inline-block size-[8px] rounded-full ${resultStatusDotClassName}`}
              />
              <span className='truncate'>{resultStatusDisplayText}</span>
            </span>
          </div>
        </div>

        <div className='grid grid-cols-1 gap-x-2 gap-y-2 md:grid-cols-2 xl:grid-cols-3'>
          <div className='flex min-w-0 items-center'>
            <span className='w-[120px] shrink-0'>时间：</span>
            <span className='text-text-primary min-w-0 truncate'>
              {detailResponse.createdTime}
            </span>
          </div>
          <div className='flex min-w-0 items-center'>
            <span className='w-[120px] shrink-0'>用户反馈：</span>
            <span className='text-text-primary min-w-0 truncate'>
              {feedbackText}
            </span>
          </div>
        </div>
      </div>

      <div className='border-border bg-background mt-4 rounded-[8px] border p-4'>
        <div className='rounded-[8px] bg-[linear-gradient(180deg,#F7FAFF_1%,#FCFEFF_48%,#F6FAFF_99%)] p-6 dark:bg-[linear-gradient(180deg,var(--layout),var(--background))] mx-auto w-full max-w-[840px] space-y-6'>

            {conversationModules.length > 0 ? (
              conversationModules.map((conversationModule) => {
                const target = getMathLogDetailScheduledTaskTarget(
                  detailResponse,
                  conversationModule
                )
                return (
                  <MathLogMessage
                    key={conversationModule.id}
                    conversationModule={conversationModule}
                    onSaveScheduledTask={(nextTarget) => {
                      setSaveScheduledTaskTarget(nextTarget)
                    }}
                    scheduledTaskTarget={target}
                  />
                )
              })
            ) : (
              <div className='border-border bg-background text-text-regular rounded-[8px] border px-4 py-6 text-[14px]'>
                未找到聊天记录
              </div>
            )}

        </div>
      </div>

      <SaveScheduledTaskDialog
        open={Boolean(saveScheduledTaskTarget)}
        detail={detailResponse}
        target={saveScheduledTaskTarget}
        setOpen={(open) => {
          if (!open) {
            setSaveScheduledTaskTarget(null)
          }
        }}
      />

      <WarningRecordDialog
        open={isWarningRecordDialogOpen}
        records={warningRecords}
        setOpen={setIsWarningRecordDialogOpen}
      />
    </div>
  )
}
