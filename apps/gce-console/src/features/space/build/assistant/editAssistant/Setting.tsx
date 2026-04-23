import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  assistantModelToolsPageGet,
  databaseListGet,
  type ModelToolsDetailVO,
  type ModelToolsTypeResponse,
  type PageDataModelToolsTypeResponse,
} from '@/servers'
import type { RequestResult } from '@/servers/request/request'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Button,
  Input,
  Switch,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Temperature,
} from '@gce/ui'
import {
  CircleHelp,
  CircleMinus,
  CirclePlus,
  Plus,
  RefreshCw,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useFilePreview } from '@/hooks/use-file-preview'
import { ToolIcon } from '@/components/bs-icons/tool'
import InputList from '@/components/common/input-list'
import KnowledgeSelect from '@/components/common/knowledge-select'
import SvgIcon from '@/components/common/svg-icon'
import { TitleIconBg } from '@/features/space/build/flow/cardComponent'
import LabelSelect, {
  UPDATETYPE,
} from '@/features/space/build/flow/selectComponent/LabelSelect'
import { createAssistantDatabaseKey } from '../assistant-database'
import {
  useAssistantStore,
  type AssistantDatabaseItem,
  type AssistantInteractionConfigState,
} from '../assistant-store'
import DatabaseSelectSheet from './DatabaseSelectSheet'
import ModelSelect from './ModelSelect'

type SelectedTool = {
  id: number | string
  name: string
  tool_key?: string
}

type ToolDetailWithId = ModelToolsDetailVO & { id?: number }
type ToolGroup = Omit<ModelToolsTypeResponse, 'children'> & {
  children?: ToolDetailWithId[]
}
type DatabaseOption = {
  id: number
  name: string
}

type ToolItemRowProps = {
  tool: ToolDetailWithId
  toolId: string
  group?: ToolGroup
  isSelected: boolean
  selectLabel: string
  selectedLabel: string
  onSelect: () => void
}

const ToolItemRow = ({
  tool,
  toolId,
  group,
  isSelected,
  selectLabel,
  selectedLabel,
  onSelect,
}: ToolItemRowProps) => {
  const logoId =
    (tool as { logo_file_id?: string }).logo_file_id || group?.logo_file_id
  const { previewUrl, load } = useFilePreview()

  useEffect(() => {
    if (logoId) {
      void load(logoId)
    }
  }, [logoId, load])

  const description = tool.desc?.trim() || '暂无描述'
  const showImage = Boolean(logoId && previewUrl)

  return (
    <div className='border-border/60 hover:bg-muted/40 flex items-start justify-between gap-3 rounded-sm border px-3 py-2.5 transition-colors'>
      <div className='flex min-w-0 items-start gap-3'>
        <div className='mt-0.5 shrink-0'>
          {showImage ? (
            <img
              src={previewUrl}
              alt={tool.name ?? '工具图标'}
              className='border-border/60 h-8 w-8 shrink-0 rounded-sm border object-cover'
            />
          ) : (
            <TitleIconBg id={toolId} className='h-8 w-8 shrink-0'>
              <ToolIcon />
            </TitleIconBg>
          )}
        </div>
        <div className='min-w-0'>
          <div className='text-foreground truncate text-sm font-medium'>
            {tool.name ?? '未命名工具'}
          </div>
          <div className='text-muted-foreground line-clamp-2 text-xs'>
            {description}
          </div>
        </div>
      </div>
      <Button
        size='sm'
        variant={isSelected ? 'secondary' : 'outline'}
        disabled={isSelected}
        onClick={onSelect}
        className='shrink-0'
      >
        {isSelected ? selectedLabel : selectLabel}
      </Button>
    </div>
  )
}

type ToolsSheetProps = {
  select: SelectedTool[]
  onSelect: (tool: SelectedTool) => void
  children: ReactNode
}

const guardRequest = async <T,>(promise: Promise<RequestResult<T>>) => {
  const result = await promise
  if (result.error) throw result.error
  return result.data
}

const resolveToolId = (item: { id?: number | string }) =>
  item.id !== undefined ? String(item.id) : ''

const normalizeDatabaseOptions = (content: unknown): DatabaseOption[] => {
  if (!Array.isArray(content)) return []
  return content
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const data = item as {
        db_id?: number
        id?: number
        name?: string
      }
      const resolvedId =
        typeof data.db_id === 'number'
          ? data.db_id
          : typeof data.id === 'number'
            ? data.id
            : undefined
      if (typeof resolvedId !== 'number') return null
      return {
        id: resolvedId,
        name: data.name ?? String(resolvedId),
      }
    })
    .filter((item): item is DatabaseOption => !!item)
}

const ToolsSheet = ({ select, onSelect, children }: ToolsSheetProps) => {
  const [open, setOpen] = useState(false)
  const [toolType, setToolType] = useState<1 | 2>(1)
  const [openGroups, setOpenGroups] = useState<string[]>([])
  const { t } = useTranslation('flow')
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id

  const { data, isLoading } = useQuery<PageDataModelToolsTypeResponse>({
    queryKey: ['AssistantToolsSheetKey', spaceId, toolType],
    enabled: open && !!spaceId,
    queryFn: () => {
      const emptyToolsPage: PageDataModelToolsTypeResponse = {
        page: { total: 0, size: 0 },
        content: [],
      }
      if (!spaceId) return Promise.resolve(emptyToolsPage)
      return guardRequest(
        assistantModelToolsPageGet({
          status: 2,
          space_id: spaceId,
          system: true,
          type: toolType,
          current: 1,
          size: 999,
        })
      ).then((result) => result ?? emptyToolsPage)
    },
  })

  const toolGroups = (data?.content ?? []) as ToolGroup[]
  const selectedKeys = useMemo(
    () => new Set(select.map(resolveToolId).filter((key) => key.length > 0)),
    [select]
  )

  const handleSelect = (tool: ToolDetailWithId) => {
    const toolId = tool.id
    if (toolId === undefined || toolId === null) return
    const normalizedId = String(toolId)
    if (selectedKeys.has(normalizedId)) return
    onSelect({ id: toolId, name: tool.name ?? '', tool_key: tool.tool_key })
    // setOpen(false)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent
        className='flex flex-col sm:max-w-lg'
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
        overlayProps={{
          onPointerDown: (event) => {
            event.stopPropagation()
            setOpen(false)
          },
          onClick: (event) => event.stopPropagation(),
        }}
      >
        <SheetHeader>
          <SheetTitle>{t('selectTool')}</SheetTitle>
        </SheetHeader>
        <div className='mt-3 flex gap-2'>
          <Button
            size='sm'
            variant={toolType === 1 ? 'secondary' : 'outline'}
            onClick={() => setToolType(1)}
          >
            API 工具
          </Button>
          <Button
            size='sm'
            variant={toolType === 2 ? 'secondary' : 'outline'}
            onClick={() => setToolType(2)}
          >
            MCP 工具
          </Button>
        </div>
        <div className='mt-4 flex-1 overflow-y-auto pr-4'>
          {!activeSpace?.id && (
            <div className='text-muted-foreground text-sm'>
              {t('selectSpaceFirst')}
            </div>
          )}
          {activeSpace?.id && isLoading && (
            <div className='text-muted-foreground text-sm'>{t('loading')}</div>
          )}
          {activeSpace?.id && !isLoading && toolGroups.length === 0 && (
            <div className='text-muted-foreground text-sm'>{t('noTools')}</div>
          )}
          {activeSpace?.id && toolGroups.length > 0 && (
            <Accordion
              type='multiple'
              className='w-full'
              value={openGroups}
              onValueChange={setOpenGroups}
            >
              {toolGroups.map((group, index) => (
                <AccordionItem
                  key={group.name ?? index}
                  value={group.name ?? String(index)}
                  className='border-none'
                >
                  <AccordionTrigger className='atai-label py-2'>
                    <span className='break-all'>
                      {group.name ?? t('unnamedCategory')}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className='space-y-2 pb-2'>
                    {(group.children ?? []).map((tool) => {
                      const toolId = resolveToolId(tool)
                      if (!toolId) return null
                      const isSelected = selectedKeys.has(toolId)
                      return (
                        <ToolItemRow
                          key={toolId}
                          tool={tool}
                          toolId={toolId}
                          group={group}
                          isSelected={isSelected}
                          selectLabel={t('select')}
                          selectedLabel={t('selected')}
                          onSelect={() => handleSelect(tool)}
                        />
                      )
                    })}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

export default function Setting() {
  const { t } = useTranslation('flow')
  const { activeSpace } = useAuth()
  const { assistantState, dispatchAssistant } = useAssistantStore()
  const interactionConfig = assistantState.interactionConfig
  const [openDatabaseGroups, setOpenDatabaseGroups] = useState<string[]>([])

  const { data: databaseOptions = [] } = useQuery<DatabaseOption[]>({
    queryKey: ['assistant-setting-database-list', activeSpace?.id],
    enabled: !!activeSpace?.id,
    queryFn: async () => {
      if (!activeSpace?.id) return []
      const result = await guardRequest(
        databaseListGet({
          space_id: activeSpace.id,
          page: 1,
          size: 999,
        })
      )
      return normalizeDatabaseOptions(result?.content)
    },
  })

  const databaseNameMap = useMemo(() => {
    return databaseOptions.reduce<Record<number, string>>((acc, item) => {
      acc[item.id] = item.name
      return acc
    }, {})
  }, [databaseOptions])

  const groupedDatabaseTables = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string
        dbId?: number
        dbName: string
        tables: AssistantDatabaseItem[]
      }
    >()

    assistantState.databaseList.forEach((item) => {
      const groupKey =
        typeof item.dbId === 'number'
          ? `${item.resourceType}-db-${item.dbId}`
          : `${item.resourceType}-db-unknown`
      const dbName =
        typeof item.dbId === 'number'
          ? (databaseNameMap[item.dbId] ??
            `${t('databaseConfig.databaseId')}: ${item.dbId}`)
          : t('databaseConfig.unknownDatabase')
      const existing = groups.get(groupKey)
      if (existing) {
        existing.tables.push(item)
        return
      }
      groups.set(groupKey, {
        key: groupKey,
        dbId: item.dbId,
        dbName,
        tables: [item],
      })
    })

    return Array.from(groups.values())
  }, [assistantState.databaseList, databaseNameMap, t])

  useEffect(() => {
    setOpenDatabaseGroups((prev) => {
      const nextKeys = groupedDatabaseTables.map((group) => group.key)
      if (nextKeys.length === 0) return []
      const kept = prev.filter((key) => nextKeys.includes(key))
      if (kept.length === nextKeys.length) return kept
      return nextKeys
    })
  }, [groupedDatabaseTables])

  const interactionItems: Array<{
    key: keyof AssistantInteractionConfigState
    label: string
    tip: string
  }> = [
    {
      key: 'deepThinking',
      label: t('build.deepThinking'),
      tip: t('build.deepThinkingTip'),
    },
    {
      key: 'webSearch',
      label: t('build.webSearch'),
      tip: t('build.webSearchTip'),
    },
    {
      key: 'fileUpload',
      label: t('build.fileUpload'),
      tip: t('build.fileUploadTip'),
    },
    {
      key: 'multiTurn',
      label: t('build.multiTurn'),
      tip: t('build.multiTurnTip'),
    },
    {
      key: 'voiceInput',
      label: t('build.voiceInput'),
      tip: t('build.voiceInputTip'),
    },
  ]

  const handleInteractionToggle = (
    key: keyof AssistantInteractionConfigState,
    checked: boolean
  ) => {
    dispatchAssistant('setting', {
      interactionConfig: {
        ...assistantState.interactionConfig,
        [key]: checked,
      },
    })
  }

  const handleTemperatureChange = useCallback(
    (val: number) => {
      if (assistantState.temperature === val) return
      dispatchAssistant('setting', { temperature: val })
    },
    [assistantState.temperature, dispatchAssistant]
  )

  return (
    <div
      id='assistant-setting'
      className='scrollbar-hide h-full w-[50%] overflow-y-auto bg-background-main-content px-3 py-2'
    >
      <div className='mt-2 flex items-center gap-2 py-3'>
        <span className='text-foreground text-base font-medium'>
          {t('build.basicConfiguration')}
        </span>
      </div>
      <Accordion type='multiple' className='w-full'>
        <AccordionItem
          value='model'
          className='mb-2 overflow-hidden rounded-[8px] border border-border/40 border-b-0 bg-layout transition-all duration-300'
        >
          <AccordionTrigger className='py-3 transition-colors hover:bg-muted/60 data-[state=open]:border-b data-[state=open]:border-border/40'>
            <span className='text-foreground/90 font-medium'>
              {t('build.modelConfiguration')}
            </span>
          </AccordionTrigger>
          <AccordionContent className='pt-0 pb-0'>
            <div className='p-4'>
              <div>
                <label className='atai-label mb-2 block'>
                  {t('build.model')}
                </label>
                <ModelSelect
                  value={assistantState.modelId}
                  onChange={(val) =>
                    dispatchAssistant('setting', {
                      modelId: val.id,
                      modelName: val.label,
                    })
                  }
                />
              </div>
              <div>
                <label className='atai-label mb-2 block'>
                  {t('build.temperature')}
                </label>
                <Temperature
                  value={assistantState.temperature}
                  onChange={handleTemperatureChange}
                />
              </div>
              <div>
                <label className='atai-label mb-2 flex items-center gap-1'>
                  {t('build.maxToken')}
                  <TooltipProvider delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <CircleHelp className='text-muted-foreground/70 h-4 w-4' />
                      </TooltipTrigger>
                      <TooltipContent>{t('build.maxTokenTip')}</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </label>
                <Input
                  value={assistantState.maxToken}
                  type='number'
                  min={0}
                  onChange={(event) =>
                    dispatchAssistant('setting', {
                      maxToken: Number(event.target.value),
                    })
                  }
                  className='bg-background-main-content'
                />
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem
          value='guide'
          className='mb-2 overflow-hidden rounded-[8px] border border-border/40 border-b-0 bg-layout transition-all duration-300'
        >
          <AccordionTrigger className='py-3 transition-colors hover:bg-muted/60 data-[state=open]:border-b data-[state=open]:border-border/40'>
            <span className='text-foreground/90 font-medium'>
              {t('build.openingIntroduction')}
            </span>
          </AccordionTrigger>
          <AccordionContent className='pt-0 pb-0'>
            <div className='p-4'>
              <div>
                <label className='atai-label mb-2 block'>
                  {t('build.openingStatement')}
                </label>
                <Textarea
                  className='min-h-[64px] resize-none bg-background-main-content'
                  placeholder={t('build.assistantMessageFormat')}
                  value={assistantState.guideWord}
                  onChange={(event) =>
                    dispatchAssistant('setting', {
                      guideWord: event.target.value,
                    })
                  }
                />
                {assistantState.guideWord.length > 1000 && (
                  <p className='atai-tip mt-1'>
                    {t('build.maximumPromptLength')}
                  </p>
                )}
              </div>
              <div>
                <label className='atai-label mb-2 flex flex-row items-center gap-1'>
                  {t('build.guidingQuestions')}
                  <TooltipProvider delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <CircleHelp className='text-muted-foreground/70 h-4 w-4' />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{t('build.recommendQuestionsForUsers')}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </label>
                <InputList
                  className='bg-background-main-content'
                  value={assistantState.guideQuestion}
                  onChange={(list) =>
                    dispatchAssistant('setting', {
                      guideQuestion: list as string[],
                    })
                  }
                  placeholder={t('build.enterGuidingQuestions')}
                />
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <div className='flex items-center gap-2 py-3'>
        <span className='text-foreground text-base font-medium'>
          {t('build.knowledge')}
        </span>
      </div>
      <Accordion type='multiple' className='w-full'>
        <AccordionItem
          value='knowledge'
          className='mb-2 overflow-hidden rounded-[8px] border border-border/40 border-b-0 bg-layout transition-all duration-300'
        >
          <AccordionTrigger className='py-3 transition-colors hover:bg-muted/60 data-[state=open]:border-b data-[state=open]:border-border/40'>
            <div className='flex flex-1 items-center justify-between'>
              <span className='text-foreground/90 font-medium'>
                {t('build.knowledgeBase')}
              </span>
            </div>
          </AccordionTrigger>
          <AccordionContent className='pt-0 pb-0'>
            <div className='p-4'>
              <div className='flex gap-4'>
                <KnowledgeSelect
                  type='file'
                  multiple
                  value={assistantState.knowledgeList.map((item) => ({
                    label: item.name,
                    value: String(item.id),
                  }))}
                  onChange={(vals) =>
                    dispatchAssistant('setting', {
                      knowledgeList: vals.map((el) => ({
                        name: el.label,
                        id: Number(el.value),
                      })),
                    })
                  }
                >
                  {(reload) => (
                    <div className='flex justify-between'>
                      <Link to='/space/resource' search={{ type: 'knowledge' }}>
                        <Button variant='link'>
                          <CirclePlus size={16} className='mr-1' />{' '}
                          {t('build.createNewKnowledge')}
                        </Button>
                      </Link>
                      <Button variant='link' onClick={() => reload(1, '')}>
                        <RefreshCw size={16} className='mr-1' />{' '}
                        {t('build.refresh')}
                      </Button>
                    </div>
                  )}
                </KnowledgeSelect>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <div className='flex items-center gap-2 py-3'>
        <span className='text-foreground text-base font-medium'>
          {t('databaseConfig.title')}
        </span>
      </div>
      <Accordion type='multiple' className='w-full'>
        <AccordionItem
          value='database'
          className='mb-2 overflow-hidden rounded-[8px] border border-border/40 border-b-0 bg-layout transition-all duration-300'
        >
          <AccordionTrigger className='py-3 pr-2 transition-colors hover:bg-muted/60 data-[state=open]:border-b data-[state=open]:border-border/40'>
            <div className='flex flex-1 items-center justify-between'>
              <span className='text-foreground/90 font-medium'>
                {t('databaseConfig.selectTable')}
              </span>
            </div>
            <div
              className='ml-auto'
              onClick={(event) => event.stopPropagation()}
              onPointerDown={(event) => event.stopPropagation()}
            >
              <DatabaseSelectSheet
                value={assistantState.databaseList}
                onChange={(vals) =>
                  dispatchAssistant('setting', { databaseList: vals })
                }
              >
                <Plus className='text-muted-foreground h-4 w-4 cursor-pointer' />
              </DatabaseSelectSheet>
            </div>
          </AccordionTrigger>
          <AccordionContent className='pt-0 pb-0'>
            <div className='p-2 pt-0'>
              <div className='space-y-2'>
                {assistantState.databaseList.length === 0 && (
                  <div className='text-muted-foreground text-xs'>
                    {t('databaseConfig.selectTableHint')}
                  </div>
                )}
                {groupedDatabaseTables.length > 0 && (
                  <Accordion
                    type='multiple'
                    className='w-full space-y-2'
                    value={openDatabaseGroups}
                    onValueChange={setOpenDatabaseGroups}
                  >
                    {groupedDatabaseTables.map((group) => (
                      <AccordionItem
                        key={group.key}
                        value={group.key}
                        className='overflow-hidden'
                      >
                        <AccordionTrigger className='py-2.5 [&>svg]:order-last [&>svg]:mr-0 [&>svg]:ml-2'>
                          <span>{group.dbName}</span>
                        </AccordionTrigger>
                        <AccordionContent className='space-y-2'>
                          {group.tables.map((item) => (
                            <div
                              key={item.id}
                              className='mt-1 flex items-center justify-between rounded-sm border border-border bg-background-main-content p-2'
                            >
                              <div className='flex min-w-0 items-center gap-2'>
                                <SvgIcon
                                  width={40}
                                  height={40}
                                  name='datatable'
                                ></SvgIcon>
                                <div className='min-w-0'>
                                  <p className='text-[14px] font-medium'>
                                    {item.name}
                                  </p>
                                  <p className='text-muted-foreground truncate'>
                                    {item.description ||
                                      `${t('databaseConfig.tableId')}: ${item.id}`}
                                  </p>
                                </div>
                              </div>
                              <Switch
                                checked
                                texts={[
                                  t('databaseConfig.notAdded'),
                                  t('databaseConfig.added'),
                                ]}
                                onCheckedChange={(checked) => {
                                  if (checked) return
                                  dispatchAssistant('setting', {
                                    databaseList:
                                      assistantState.databaseList.filter(
                                        (db) =>
                                          createAssistantDatabaseKey(db) !==
                                          createAssistantDatabaseKey(item)
                                      ),
                                  })
                                }}
                              />
                            </div>
                          ))}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                )}
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <div className='flex items-center gap-2 py-3'>
        <span className='text-foreground text-base font-medium'>
          {t('build.abilities')}
        </span>
      </div>
      <Accordion type='multiple' className='w-full'>
        <AccordionItem
          value='tools'
          className='mb-2 overflow-hidden rounded-[8px] border border-border/40 border-b-0 bg-layout transition-all duration-300'
        >
          <AccordionTrigger className='py-3 transition-colors hover:bg-muted/60 data-[state=open]:border-b data-[state=open]:border-border/40'>
            <div className='flex flex-1 items-center justify-between'>
              <span className='text-foreground/90 font-medium'>
                {t('build.tools')}
              </span>
              <ToolsSheet
                select={assistantState.toolList}
                onSelect={(tool) =>
                  dispatchAssistant('setting', {
                    toolList: [...assistantState.toolList, tool],
                  })
                }
              >
                <Plus
                  className='text-primary mr-2'
                  onClick={(event) => event.stopPropagation()}
                />
              </ToolsSheet>
            </div>
          </AccordionTrigger>
          <AccordionContent className='pt-0 pb-0'>
            <div className='space-y-2 p-4'>
              {assistantState.toolList.map((tool) => {
                const toolId = resolveToolId(tool)
                if (!toolId) return null
                return (
                  <div
                    key={toolId}
                    className='group mt-2 flex items-center justify-between'
                  >
                    <div className='flex items-center gap-2'>
                      <TitleIconBg id={toolId} className='h-7 w-7'>
                        <ToolIcon />
                      </TitleIconBg>
                      <p className='text-sm'>{tool.name}</p>
                    </div>
                    <CircleMinus
                      className='text-primary hidden h-4 w-4 group-hover:block'
                      onClick={() =>
                        dispatchAssistant('setting', {
                          toolList: assistantState.toolList.filter(
                            (item) => resolveToolId(item) !== toolId
                          ),
                        })
                      }
                    />
                  </div>
                )
              })}
            </div>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem
          value='interaction'
          className='mb-2 overflow-hidden rounded-[8px] border border-border/40 border-b-0 bg-layout transition-all duration-300'
        >
          <AccordionTrigger className='py-3 transition-colors hover:bg-muted/60 data-[state=open]:border-b data-[state=open]:border-border/40'>
            <span className='text-foreground/90 font-medium'>
              {t('build.interactionSettings')}
            </span>
          </AccordionTrigger>
          <AccordionContent className='pt-0 pb-0'>
            <div className='p-4'>
              <TooltipProvider delayDuration={200}>
                {interactionItems.map((item, index) => (
                  <div
                    key={item.key}
                    className={`flex items-center justify-between py-2 ${
                      index < interactionItems.length - 1
                        ? 'border-border/50 border-b'
                        : ''
                    }`}
                  >
                    <div className='flex items-center gap-1'>
                      <span className='atai-label'>{item.label}</span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <CircleHelp className='text-muted-foreground h-4 w-4' />
                        </TooltipTrigger>
                        <TooltipContent className='max-w-sm'>
                          <p className='text-sm whitespace-normal'>
                            {item.tip}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <Switch
                      checked={interactionConfig[item.key]}
                      texts={[
                        t('build.interactionOn'),
                        t('build.interactionOff'),
                      ]}
                      onCheckedChange={(checked) =>
                        handleInteractionToggle(item.key, checked)
                      }
                    />
                  </div>
                ))}
              </TooltipProvider>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  )
}
