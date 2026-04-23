import { useEffect, useMemo, useRef, useState } from 'react'
import { DialogContent, DialogFooter, Button, Textarea } from '@gce/ui'
import { RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { fetchEventSource } from '@microsoft/fetch-event-source'
import { useToast } from '@/hooks/use-toast'
import { assistantAutoTaskPost } from '@/servers'
import appConfig from '@/config/app'
import { getApiBaseURL } from '@/lib/base-ur'
import { getToken } from '@/lib/token'
import { useFilePreview } from '@/hooks/use-file-preview'
import { ToolIcon } from '@/components/bs-icons/tool'
import { TitleIconBg } from '@/features/space/build/flow/cardComponent'
import { useAssistantStore } from '../assistant-store'
import { LoadIcon } from '@/components/bs-icons/loading'

export type AutoPromptDialogProps = {
  onOpenChange: (open: boolean) => void
}

type RouteParams = {
  id?: string
}

type AutoToolItem = {
  id: number | string
  name: string
  tool_key?: string
  description?: string
  logo_file_id?: string
}

const parseTaskId = (payload: unknown): string | undefined => {
  if (!payload || typeof payload !== 'object') return undefined
  const data = payload as { task_id?: string; taskId?: string; data?: { task_id?: string; taskId?: string } }
  return data.task_id ?? data.taskId ?? data.data?.task_id ?? data.data?.taskId
}

const isValidToolId = (value: unknown): value is number | string => {
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value === 'string') return value.trim().length > 0
  return false
}

const getToolName = (value: unknown): string => {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : ''
}

const normalizeToolList = (payload: unknown): AutoToolItem[] => {
  if (!Array.isArray(payload)) return []
  const unique = new Set<string>()

  return payload
    .map((item): AutoToolItem | null => {
      if (!item || typeof item !== 'object') return null
      const data = item as {
        id?: unknown
        tool_key?: unknown
        name?: unknown
        desc?: unknown
        description?: unknown
        logo_file_id?: unknown
        tool_detail?: {
          name?: unknown
          title?: unknown
          tool_key?: unknown
          desc?: unknown
          description?: unknown
          logo_file_id?: unknown
        } | null
      }

      const resolvedId = isValidToolId(data.id) ? data.id : undefined

      const resolvedName =
        getToolName(data.name) ||
        getToolName(data.tool_detail?.name) ||
        getToolName(data.tool_detail?.title)
      const resolvedDescription =
        getToolName(data.desc) ||
        getToolName(data.description) ||
        getToolName(data.tool_detail?.desc) ||
        getToolName(data.tool_detail?.description)

      if (resolvedId === undefined || !resolvedName) return null

      const dedupeKey = String(resolvedId)
      if (unique.has(dedupeKey)) return null
      unique.add(dedupeKey)

      const toolKey = getToolName(data.tool_key) || getToolName(data.tool_detail?.tool_key)
      const logoFileId =
        getToolName(data.logo_file_id) || getToolName(data.tool_detail?.logo_file_id)

      const baseItem: AutoToolItem = {
        id: resolvedId,
        name: resolvedName,
        ...(resolvedDescription ? { description: resolvedDescription } : {}),
        ...(logoFileId ? { logo_file_id: logoFileId } : {}),
      }

      return toolKey
        ? { ...baseItem, tool_key: toolKey }
        : baseItem
    })
    .filter((item): item is AutoToolItem => !!item)
}

type ToolPreviewCardProps = {
  tool: AutoToolItem
}

const ToolPreviewCard = ({ tool }: ToolPreviewCardProps) => {
  const { previewUrl, load } = useFilePreview()

  useEffect(() => {
    if (tool.logo_file_id) {
      void load(tool.logo_file_id)
    }
  }, [tool.logo_file_id, load])

  const showImage = Boolean(tool.logo_file_id && previewUrl)

  return (
    <div className="flex items-start gap-3 rounded-sm border border-border/60 bg-background/90 px-3 py-2.5">
      <div className="mt-0.5 shrink-0">
        {showImage ? (
          <img
            src={previewUrl}
            alt={tool.name}
            className="h-8 w-8 rounded-sm border border-border/60 object-cover"
          />
        ) : (
          <TitleIconBg id={String(tool.id)} className="h-8 w-8 shrink-0">
            <ToolIcon />
          </TitleIconBg>
        )}
      </div>
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-foreground">{tool.name}</div>
        <div className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
          {tool.description ?? '暂无描述'}
        </div>
      </div>
    </div>
  )
}

export default function AutoPromptDialog({ onOpenChange }: AutoPromptDialogProps) {
  const { t } = useTranslation('flow')
  const { message } = useToast()
  const { id } = useParams({ strict: false }) as RouteParams
  const { assistantState, dispatchAssistant } = useAssistantStore()

  const assistantId = useMemo(() => {
    const parsed = Number(id ?? assistantState.id)
    return Number.isNaN(parsed) ? undefined : parsed
  }, [id, assistantState.id])

  const [loading, setLoading] = useState(false)
  const [promptText, setPromptText] = useState('')
  const [guideWordText, setGuideWordText] = useState('')
  const [questions, setQuestions] = useState<string[]>([])
  const [tools, setTools] = useState<AutoToolItem[]>([])
  const abortRef = useRef<AbortController | null>(null)
  const finishedRef = useRef(false)

  const runTask = async () => {
    if (!assistantId) return
    setLoading(true)
    setPromptText('')
    setGuideWordText('')
    setQuestions([])
    setTools([])
    finishedRef.current = false

    const { data, error } = await assistantAutoTaskPost({
      assistant_id: assistantId,
      prompt: assistantState.prompt || '',
    })

    if (error) {
      setLoading(false)
      return
    }

    const taskId = parseTaskId(data)
    if (!taskId) {
      setLoading(false)
      return
    }

    const baseUrl = (getApiBaseURL() || '').replace(/\/$/, '')
    const apiUrl = `${baseUrl}/atai-agent-platform/api/v1/assistant/auto?task_id=${taskId}`
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const token = getToken()
    const headers: Record<string, string> = {
      'app-id': 'app-0001',
    }
    if (token) {
      headers[appConfig.localStorage.tokenKey] = token
    }

    void fetchEventSource(apiUrl, {
      method: 'GET',
      signal: controller.signal,
      headers,
      onmessage: (event) => {
        if (!event.data) return
        const parsed = JSON.parse(event.data) as { type?: string; message?: unknown }
        switch (parsed.type) {
          case 'prompt':
            setPromptText((prev) => prev + String(parsed.message ?? '').replace('```markdown', ''))
            break
          case 'guide_word':
            setGuideWordText((prev) => prev + String(parsed.message ?? ''))
            break
          case 'guide_question':
            setQuestions(Array.isArray(parsed.message) ? parsed.message.filter(Boolean) : [])
            break
          case 'tool_list':
            setTools(normalizeToolList(parsed.message))
            break
          case 'end':
            finishedRef.current = true
            setLoading(false)
            if (parsed.message) {
              message({ title: t('prompt'), variant: 'error', description: String(parsed.message) })
            }
            // controller.abort() //解决不能继续请求的问题
            abortRef.current = null
            break
          default:
            break
        }
      },
      onclose: () => {
        setLoading(false)
        controller.abort()
        abortRef.current = null
        throw new Error('Auto prompt stream closed')
      },
      onerror: (error) => {
        setLoading(false)
        if (!controller.signal.aborted && !finishedRef.current) {
          message({ title: t('prompt'), variant: 'error', description: t('requestFailedRetry') })
        }
        controller.abort()
        abortRef.current = null
        throw error
      },
    })
  }

  useEffect(() => {
    runTask()
    return () => {
      abortRef.current?.abort()
      abortRef.current = null
    }
  }, [])

  const handleUsePrompt = () => {
    dispatchAssistant('prompt', { prompt: promptText })
    message({ title: t('prompt'), variant: 'success', description: t('build.promptReplaced') })
  }

  const handleUseGuideWord = () => {
    dispatchAssistant('guideWord', { guideWord: guideWordText })
    message({ title: t('prompt'), variant: 'success', description: t('build.openingReplaced') })
  }

  const handleUseQuestions = () => {
    dispatchAssistant('guideQuestion', { guideQuestion: [...questions, ''] })
    message({ title: t('prompt'), variant: 'success', description: t('build.guideReplaced') })
  }

  const handleUseTools = () => {
    dispatchAssistant('toolList', {
      toolList: tools.map((tool) =>
        tool.tool_key
          ? { id: tool.id, name: tool.name, tool_key: tool.tool_key }
          : { id: tool.id, name: tool.name }
      ),
    })
    message({ title: t('prompt'), variant: 'success', description: t('build.toolsReplaced') })
  }

  const handleUseAll = () => {
    dispatchAssistant('prompt', { prompt: promptText })
    dispatchAssistant('guideWord', { guideWord: guideWordText })
    dispatchAssistant('guideQuestion', { guideQuestion: [...questions, ''] })
    dispatchAssistant('toolList', {
      toolList: tools.map((tool) =>
        tool.tool_key
          ? { id: tool.id, name: tool.name, tool_key: tool.tool_key }
          : { id: tool.id, name: tool.name }
      ),
    })
    message({ title: t('prompt'), variant: 'success', description: t('build.allReplaced') })
    onOpenChange(false)
  }

  return (
    <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-hidden flex flex-col" close={false}>
      <div className="flex-1 overflow-y-auto">
        <div className="flex gap-6">
          <div className="w-1/2">
            <div className="flex items-center justify-between">
              <span className="text-lg font-semibold leading-none tracking-tight flex">{t('build.portraitOptimization')}{loading && <LoadIcon className="ml-2 text-gray-600" />}</span>
              <Button variant="link" size="sm" onClick={runTask} disabled={loading}>
                <RefreshCw size={14} className="mr-2" />
                {t('build.retry')}
              </Button>
            </div>
            <div className="mt-3 ml-1 my-1 rounded-sm border border-border/60 bg-primary/5 shadow-sm">
              <Textarea
                className="h-[520px] resize-none rounded-b-none border-0 bg-transparent px-4 py-3 text-sm leading-6 focus-visible:ring-0"
                placeholder={t('prompt')}
                value={promptText}
                onChange={(event) => setPromptText(event.target.value)}
              />
              <div className="flex items-center justify-end border-t border-border/50 bg-background/80 px-4 py-3">
                <Button size="sm" variant="outline" disabled={loading} onClick={handleUsePrompt}>
                  {t('build.use')}
                </Button>
              </div>
            </div>
          </div>
          <div className="w-1/2 border-l pl-6">
            <div>
              <span className="text-lg font-semibold">{t('build.automaticallyConfigurations')}</span>
            </div>
            <div className="space-y-4 mt-4">
              <div className="rounded-sm border border-border/60 bg-muted/30 shadow-sm">
                <div className="px-4 pt-3 text-sm font-medium">{t('build.openingRemarks')}</div>
                <div className="px-4 pb-3 pt-2">
                  <Textarea
                    className="h-28 resize-none border-border/70 bg-background/90 text-sm leading-6"
                    value={guideWordText}
                    onChange={(event) => setGuideWordText(event.target.value)}
                  />
                </div>
                <div className="flex items-center justify-end border-t border-border/50 bg-background/70 px-4 py-2.5">
                  <Button size="sm" variant="outline" disabled={loading} onClick={handleUseGuideWord}>
                    {t('build.use')}
                  </Button>
                </div>
              </div>
              <div className="rounded-sm border border-border/60 bg-muted/30 shadow-sm">
                <div className="px-4 pt-3 text-sm font-medium">{t('build.guidingQuestions')}</div>
                <div className="px-4 pb-3 pt-2">
                  <div className="max-h-28 overflow-y-auto pr-1 text-sm text-muted-foreground space-y-1.5">
                    {questions.length === 0 && <div>{t('noData')}</div>}
                    {questions.map((item, index) => (
                      <div key={`${item}-${index}`}>{item}</div>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-end border-t border-border/50 bg-background/70 px-4 py-2.5">
                  <Button size="sm" variant="outline" disabled={loading} onClick={handleUseQuestions}>
                    {t('build.use')}
                  </Button>
                </div>
              </div>
              <div className="rounded-sm border border-border/60 bg-muted/30 shadow-sm">
                <div className="px-4 pt-3 text-sm font-medium">{t('build.tools')}</div>
                <div className="px-4 pb-3 pt-2">
                  <div className="max-h-44 overflow-y-auto pr-1 space-y-2">
                    {tools.length === 0 && <div>{t('noData')}</div>}
                    {tools.map((tool) => (
                      <ToolPreviewCard key={String(tool.id)} tool={tool} />
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-end border-t border-border/50 bg-background/70 px-4 py-2.5">
                  <Button size="sm" variant="outline" disabled={loading} onClick={handleUseTools}>
                    {t('build.use')}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <DialogFooter className="pt-4">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          {t('cancel')}
        </Button>
        <Button onClick={handleUseAll}>{t('build.useAll')}</Button>
      </DialogFooter>
    </DialogContent>
  )
}
