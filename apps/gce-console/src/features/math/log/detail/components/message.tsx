import { memo } from 'react'
import { Button } from '@gce/ui'
import { Plus } from 'lucide-react'
import MessageItem from '@/features/recommend/agent/chat/components/MessageItem'
import type {
  MathLogDetailConversationModule,
  MathLogDetailScheduledTaskTarget,
} from '../../type'
import {
  adaptMathLogDetailMessage,
  getMathLogDetailMessageSql,
} from '../message-adapter'

type MathLogMessageProps = {
  conversationModule: MathLogDetailConversationModule
  onSaveScheduledTask: (
    target: MathLogDetailScheduledTaskTarget
  ) => void
  scheduledTaskTarget: MathLogDetailScheduledTaskTarget | null
}


/**
 * Math Log 详情页一问一答模块组件。
 * @param props 模块渲染参数。
 * @returns 单个模块视图。
 */
function MathLogMessage({
  conversationModule,
  onSaveScheduledTask,
  scheduledTaskTarget,
}: MathLogMessageProps) {
  const questionMessage = conversationModule.question
    ? adaptMathLogDetailMessage(conversationModule.question)
    : null
  const answerMessage = adaptMathLogDetailMessage(conversationModule.answer)
  const sqlText = getMathLogDetailMessageSql(conversationModule.answer)
  const canSaveScheduledTask = Boolean(
    scheduledTaskTarget && sqlText
  )

  if (!answerMessage) {
    return null
  }

  return (
    <>
      <div className='mb-4 flex items-center justify-end gap-4'>
        <Button
          type='button'
          className='bg-primary text-primary-foreground hover:bg-primary/90 h-[32px] rounded-[4px] px-4 text-[14px] disabled:cursor-not-allowed disabled:opacity-50'
          disabled={!canSaveScheduledTask || !scheduledTaskTarget}
          onClick={() => {
            if (!scheduledTaskTarget) {
              return
            }
            onSaveScheduledTask(scheduledTaskTarget)
          }}
        >
          <Plus className='mr-1 size-4' />
          存为定时任务
        </Button>
      </div>

      <div className='border-border mb-4 border-t' />

      <div className='space-y-4'>
        {questionMessage ? <MessageItem message={questionMessage} /> : null}
        <MessageItem message={answerMessage} />
      </div>

    </>
  )
}

export default memo(MathLogMessage)
