import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Textarea,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/auth-provider'
import {
  configGetOtherSceneLlmGet,
  evaluationEvaluationRuleRunPost,
  workflowListGet,
} from '@/servers'
import PromptOptimizeDialog from '@/features/space/resource/prompt/prompt-optimize-dialog'
import PromptVariableInput from '@/features/space/resource/prompt/prompt-variable-input'

type ExecType = 'ASSISTANT' | 'WORKFLOW'

type EvaluationRuleDebugPreviewDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  prompt: string
  onPromptChange: (value: string) => void
  promptEditable?: boolean
}

const resolveString = (value?: unknown) => {
  if (value === undefined || value === null) return ''
  return String(value)
}

const RequiredText = ({ children }: { children: string }) => (
  <div className="text-sm font-medium">
    {children}
    <span className="ml-1 text-destructive">*</span>
  </div>
)

export default function EvaluationRuleDebugPreviewDialog({
  open,
  onOpenChange,
  prompt,
  onPromptChange,
  promptEditable = true,
}: EvaluationRuleDebugPreviewDialogProps) {
  const { t } = useTranslation('space')
  const { toast } = useToast()
  const { activeSpace } = useAuth()
  const [execType, setExecType] = useState<ExecType>('ASSISTANT')
  const [targetId, setTargetId] = useState('')
  const [judgeModel, setJudgeModel] = useState('')
  const [userInput, setUserInput] = useState('')
  const [runLoading, setRunLoading] = useState(false)
  const [actualOutput, setActualOutput] = useState('')
  const [score, setScore] = useState('')
  const [reason, setReason] = useState('')
  const [optimizeOpen, setOptimizeOpen] = useState(false)
  const optimizeContainerRef = useRef<HTMLDivElement | null>(null)

  const hasPrompt = Boolean(prompt?.trim())

  const handleDialogChange = (nextOpen: boolean) => {
    if (!nextOpen && optimizeOpen) return
    onOpenChange(nextOpen)
  }

  const handleInteractOutside = (event: Event) => {
    if (optimizeOpen) {
      event.preventDefault()
    }
  }

  const resetResult = () => {
    setRunLoading(false)
    setActualOutput('')
    setScore('')
    setReason('')
  }

  useEffect(() => {
    if (!open) {
      resetResult()
      setOptimizeOpen(false)
    }
  }, [open])

  useEffect(() => {
    setTargetId('')
    resetResult()
  }, [execType])

  const { data: modelRes, isFetching: modelLoading } = useQuery({
    queryKey: ['evaluationDebugModels'],
    queryFn: () => configGetOtherSceneLlmGet(),
    gcTime: 0,
  })

  const judgeOptions =
    modelRes?.data
      ?.filter((item) => item.key === 'evaluation_llm')
      ?.map((item) => ({
        div: item.config?.modelName || item.key,
        value: item.config?.modelId ? String(item.config.modelId) : item.key,
      })) || []

  const { data: assistantRes, isFetching: assistantLoading } = useQuery({
    queryKey: ['evaluationDebugAssistants', activeSpace?.id, activeSpace?.type],
    queryFn: () =>
      workflowListGet({
        space_id: activeSpace?.id as number,
        space_type: activeSpace?.type as number,
        flow_type: 3,
        current: 1,
        size: 50,
      }),
    enabled: !!activeSpace,
    gcTime: 0,
  })

  const assistantOptions =
    assistantRes?.data?.content?.map((item) => ({
      div: item.name || t('evaluation.assistantFallback', { id: item.id }),
      value: String(item.id),
    })) || []

  const { data: workflowRes, isFetching: workflowLoading } = useQuery({
    queryKey: ['evaluationDebugWorkflows', activeSpace?.id, activeSpace?.type],
    queryFn: () =>
      workflowListGet({
        space_id: activeSpace?.id as number,
        space_type: activeSpace?.type as number,
        flow_type: 2,
        current: 1,
        size: 50,
      }),
    enabled: !!activeSpace,
    gcTime: 0,
  })

  const workflowOptions =
    workflowRes?.data?.content?.map((item) => ({
      div: item.name,
      value: String(item.id),
    })) || []

  const execTypeOptions = useMemo(
    () => [
      { value: 'ASSISTANT', div: t('evaluation.execType.assistant') },
      { value: 'WORKFLOW', div: t('evaluation.execType.workflow') },
    ],
    [t]
  )

  const targetOptions = execType === 'WORKFLOW' ? workflowOptions : assistantOptions
  const targetLoading = execType === 'WORKFLOW' ? workflowLoading : assistantLoading

  const handleRun = async () => {
    if (!prompt?.trim()) {
      toast.error(t('rulePromptRequired'))
      return
    }
    if (!judgeModel) {
      toast.error(t('evaluation.judgeModelRequired'))
      return
    }
    if (!targetId) {
      toast.error(t('evaluation.targetRequired'))
      return
    }
    if (!userInput.trim()) {
      toast.error(t('evaluation.userInputRequired'))
      return
    }

    const modelId = Number(judgeModel)
    if (Number.isNaN(modelId)) {
      toast.error(t('evaluation.judgeModelRequired'))
      return
    }
    setRunLoading(true)
    const { data, error } = await evaluationEvaluationRuleRunPost({
      exec_type: execType,
      model_id: modelId,
      unique_id: Number(targetId),
      prompt: prompt.trim(),
      user_input: userInput.trim(),
    })
    setRunLoading(false)
    if (error) {
      toast.error(t('evaluation.tryRunFailed'))
      return
    }

    const payload = data as unknown
    const firstItem =
      Array.isArray(payload) && payload.length > 0
        ? (payload[0] as Record<string, unknown>)
        : (payload as Record<string, unknown> | undefined)
    const actual =
      resolveString(firstItem?.actualOutput) || resolveString(firstItem?.actual_output)
    const scoreValue = resolveString(firstItem?.score)
    const reasonValue =
      resolveString(firstItem?.reason) || resolveString(firstItem?.reason_text)

    setActualOutput(actual)
    setScore(scoreValue)
    setReason(reasonValue)
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogContent
        className="sm:max-w-[1000px] max-h-[85vh] overflow-hidden flex flex-col"
        onInteractOutside={handleInteractOutside}
        onPointerDownOutside={handleInteractOutside}
      >
        <DialogHeader>
          <DialogTitle>{t('evaluation.debugPreviewTitle')}</DialogTitle>
        </DialogHeader>
        <div className="flex-1 min-h-0 overflow-y-auto px-1 pb-4">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="space-y-2">
                <RequiredText>{t('evaluation.judgeModel')}</RequiredText>
                <Select value={judgeModel} onValueChange={setJudgeModel}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('evaluation.judgeModelPlaceholder')} />
                  </SelectTrigger>
                  <SelectContent>
                    {judgeOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.div}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {modelLoading && <span className="text-xs text-muted-foreground">{t('loading')}</span>}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <RequiredText>{t('evaluation.promptConfig')}</RequiredText>
                  <Button
                    type="button"
                    size="sm"
                    variant="link"
                    className="h-auto p-0"
                    onClick={() => setOptimizeOpen(true)}
                    disabled={!promptEditable || !hasPrompt}
                  >
                    {t('prompt.AIOptimize')}
                  </Button>
                </div>
                <PromptVariableInput
                  value={prompt}
                  onChange={onPromptChange}
                  placeholder={t('rulePromptPlaceholder')}
                  disabled={!promptEditable}
                  editorClassName="min-h-[450px]"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <RequiredText>{t('evaluation.evalTypeLabel')}</RequiredText>
                <Select value={execType} onValueChange={(value) => setExecType(value as ExecType)}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('evaluation.execTypeRequired')} />
                  </SelectTrigger>
                  <SelectContent>
                    {execTypeOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.div}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <RequiredText>{t('evaluation.evalTargetLabel')}</RequiredText>
                <Select value={targetId} onValueChange={setTargetId}>
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        execType === 'WORKFLOW'
                          ? t('evaluation.selectWorkflow')
                          : t('evaluation.selectAssistant')
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {targetOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.div}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {targetLoading && (
                  <span className="text-xs text-muted-foreground">{t('loading')}</span>
                )}
              </div>

              <div className="space-y-2">
                <RequiredText>{t('evaluation.userInputLabel')}</RequiredText>
                <Textarea
                  placeholder={t('evaluation.inputPlaceholder')}
                  value={userInput}
                  onChange={(event) => setUserInput(event.target.value)}
                  className="min-h-[120px]"
                />
              </div>

              <div className="flex justify-end">
                <Button type="button" onClick={handleRun} disabled={runLoading}>
                  {runLoading && <Spinner className="mr-1 h-4 w-4" />}
                  {t('evaluation.tryRunRun')}
                </Button>
              </div>

              <div className="space-y-2">
                <div className="text-sm font-medium">{t('evaluation.actualOutputLabel')}</div>
                <Textarea
                  value={actualOutput}
                  readOnly
                  className="min-h-[120px]"
                  placeholder={t('evaluation.resultEmpty')}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm font-medium">{t('evaluation.evalResultLabel')}</div>
                <div className="grid gap-3">
                  <div className="space-y-2">
                    <div className="text-sm font-medium">{t('evaluation.scoreLabel')}</div>
                    <Input value={score} readOnly placeholder="-" />
                  </div>
                  <div className="space-y-2">
                    <div className="text-sm font-medium">{t('evaluation.reasonLabel')}</div>
                    <Textarea value={reason} readOnly className="min-h-[100px]" placeholder="-" />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div ref={optimizeContainerRef} />
        </div>
      </DialogContent>
      {typeof document !== 'undefined' && optimizeContainerRef.current
        ? createPortal(
          <PromptOptimizeDialog
            open={optimizeOpen}
            setOpen={setOptimizeOpen}
            prompt={prompt}
            type={1}
            onApply={(content) => {
              onPromptChange(content)
            }}
          />,
          optimizeContainerRef.current
        )
        : (
          <PromptOptimizeDialog
            open={optimizeOpen}
            setOpen={setOptimizeOpen}
            prompt={prompt}
            type={1}
            onApply={(content) => {
              onPromptChange(content)
            }}
          />
        )}
    </Dialog>
  )
}
