import { useMemo, useState, type DragEvent, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  assistantModelToolsPageGet,
  type ModelToolsDetailVOApiParamsAnyOfItem,
  type ModelToolsTypeResponse,
} from '@/servers'
import type { RequestResult } from '@/servers/request/request'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@gce/ui'
import { cloneDeep } from 'lodash-es'
import { ListVideo } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getToolTree } from '@/lib/flowUtils'
import { useAuth } from '@/context/auth-provider'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import NodeLogo from './FlowNode/NodeLogo'
import { type WorkflowNode } from './flow'
import {
  isQueryOperatorType,
  selectQueryOperatorTemplates,
} from './query-node-templates'
import { fetchOptionalToolsPage } from './utils/optional-tools-page'
import { getWorkflowNodeTemplate } from './workFlow'

type ToolTree = Omit<ReturnType<typeof getToolTree>, 'is_preset'> & {
  is_preset?: number | boolean
}
type ToolTreeNode = ToolTree['children'][number]
type ToolTreeInput = Parameters<typeof getToolTree>[0]
type ToolTreeItem = ToolTree & { id?: string | number }
type ToolApiParam = ToolTreeInput['children'][number]['api_params'][number]

type WorkflowTemplateNode = WorkflowNode & {
  v?: string | number
  [key: string]: unknown
}

type NodePaletteItem = {
  type: string
  name: string
  icon: ReactNode
  desc?: string
}

type SidebarClickPayload = {
  type: string
  node?: WorkflowTemplateNode | ToolTreeNode | null
}

type ToolItemProps = {
  temp: ToolTree
  index: number
  dropdown: boolean
  onDragStart: (
    event: DragEvent<HTMLDivElement>,
    data: SidebarClickPayload
  ) => void
  onClick: (type: string, toolKey: string) => void
}

type SidebarProps = {
  dropdown?: boolean
  disabledNodes?: string[]
  onInitStartNode?: (node: WorkflowTemplateNode) => void
  onClick?: (payload: SidebarClickPayload) => void
}

const ToolItem = ({
  temp,
  index,
  dropdown,
  onDragStart,
  onClick,
}: ToolItemProps) => {
  const sortData = useMemo(() => {
    const { children, is_preset } = temp
    if (children) {
      return is_preset === 2
        ? children.sort((a, b) => Number(a.id) - Number(b.id))
        : children
    }
    return []
  }, [temp])

  return (
    <AccordionItem
      key={temp.name}
      value={temp.name + index}
      className='border-none'
    >
      <AccordionTrigger className='atai-label py-2'>
        <span className='break-all'>{temp.name}</span>
      </AccordionTrigger>
      <AccordionContent className='pb-2'>
        {sortData.map((el) => (
          <Tooltip key={el.name}>
            <TooltipTrigger className='block w-full'>
              <div
                key={el.name}
                className='hover:border-border flex cursor-pointer items-center gap-2 rounded-sm border border-transparent p-2'
                onMouseEnter={(event) => {
                  if (
                    !event.currentTarget.classList.contains('border-border')
                  ) {
                    event.currentTarget.classList.add('bg-muted')
                  }
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.classList.remove('bg-muted')
                }}
                draggable={!dropdown}
                onDragStart={(event) => {
                  onDragStart(event, { type: el.type, node: el })
                }}
                onDragEnd={() => {
                  document.body.removeChild(
                    document.getElementsByClassName('cursor-dragging')[0]
                  )
                }}
                onClick={() => {
                  if (!dropdown) return
                  onClick(el.type, el.tool_key)
                }}
              >
                <NodeLogo type='tool' colorStr={el.name} />
                <span className='truncate text-sm'>{el.name}</span>
              </div>
            </TooltipTrigger>
            {el.description && (
              <TooltipContent side='right'>
                <div className='max-w-96 text-left break-all whitespace-normal'>
                  {el.description}
                </div>
              </TooltipContent>
            )}
          </Tooltip>
        ))}
      </AccordionContent>
    </AccordionItem>
  )
}

const guardRequest = async <T,>(promise: Promise<RequestResult<T>>) => {
  const result = await promise
  if (result.error) throw result.error
  return result.data
}

const normalizeApiParams = (
  params: ModelToolsDetailVOApiParamsAnyOfItem[] | undefined
): ToolApiParam[] => {
  if (!params?.length) return []
  return params.map((param, index) => {
    const record = param as Record<string, unknown>
    const nameValue =
      record.name ??
      record.param_name ??
      record.key ??
      record.id ??
      record.label
    const name =
      typeof nameValue === 'string' && nameValue.trim()
        ? nameValue
        : `param_${index + 1}`
    const description = (record.description ??
      record.desc ??
      record.remark ??
      record.title) as string | undefined
    const required =
      typeof record.required === 'boolean' ? record.required : undefined
    return { name, description, required }
  })
}

const normalizeToolGroup = (
  group: ModelToolsTypeResponse,
  t: (key: string) => string
): ToolTreeInput => ({
  name: group.name ?? t('unnamedCategory'),
  children: (group.children ?? []).map((tool) => ({
    id: tool.tool_key,
    tool_key: tool.tool_key,
    name: tool.name,
    desc: tool.desc,
    api_params: normalizeApiParams(tool.api_params),
  })),
})

type QueryNodeGroup = {
  key: string
  name: string
  nodes: WorkflowTemplateNode[]
}

/** 算子节点白名单（对齐后端已注册的节点类型 - 见 db_gpt_frontend_node_support.md） */
const ALLOWED_OPERATOR_TYPES = new Set([
  // Database（DB-GPT 迁移节点）
  'datasource_retriever',
  'db_schema_retriever',
  'db_schema_assembler',
  'schema_linking',
  'sql_executor',
  'excel_duckdb_loader',
  'duckdb_sql_executor',
  'code_dict_to_model_request',
  // Output Parser
  'output_parser',
  'openai_streaming_output',
  'common_streaming_output',
  // Converter
  'converter',
  // Query Rewrite
  'query_rewrite',
  // Rerank
  'rerank',
  // Intent Detection
  'intent_detection',
  // String Operations
  'merge_string_to_dict',
  'string_join',
  // Chunk Manager
  'chunk_manager',
  // Summary Assembler
  'summary_assembler',
  // Prompt Builder
  'prompt_builder',
  'dynamic_prompt_builder',
  'history_prompt_builder',
  // Request Builder
  'request_builder',
  'merged_request_builder',
  // Conversation
  'conversation_composer',
  'chat_history_prompt_composer',
  'pre_chat_history_load',
  'streaming_llm',
  'embedding_retriever',
  // Embedding Assembler
  'embedding_assembler',
  // 原有 base_db 节点
  'base_db',
])

export default function Sidebar({
  dropdown = false,
  disabledNodes = [],
  onInitStartNode = () => undefined,
  onClick = () => undefined,
}: SidebarProps) {
  const { activeSpace } = useAuth()
  if (!activeSpace) return <SelectSpacePlaceholder />
  const { t } = useTranslation('flow')
  const { data: tempData } = useQuery<WorkflowTemplateNode[]>({
    queryKey: ['QueryWorkFlowTempKey'],
    queryFn: () => getWorkflowNodeTemplate() as Promise<WorkflowTemplateNode[]>,
    gcTime: 0,
  })

  const getNodeDataByTemp = (temp: WorkflowTemplateNode): NodePaletteItem => {
    return {
      type: temp.type,
      name: temp.name,
      icon: <NodeLogo type={temp.type} />,
      desc: temp.description,
    }
  }

  const nodeTemps = useMemo<NodePaletteItem[]>(() => {
    if (!tempData) return []
    // TODO 追加MCP工具
    return tempData.reduce<NodePaletteItem[]>((list, temp) => {
      if (
        disabledNodes.includes(temp.type) ||
        temp.type === 'base_db' ||
        temp.source === 'dbgpt'
      )
        return list
      const newNode = getNodeDataByTemp(temp)
      temp.type === 'start'
        ? onInitStartNode(cloneDeep(temp))
        : list.push(newNode)
      return list
    }, [])
  }, [tempData, disabledNodes, onInitStartNode])

  // tool
  const { data: toolTempData } = useQuery<ToolTreeInput[]>({
    queryKey: ['QueryToolsKey', activeSpace?.id],
    enabled: !!activeSpace?.id,
    queryFn: async () => {
      const data = await fetchOptionalToolsPage(async () => {
        if (!activeSpace?.id) return undefined
        return guardRequest(
          assistantModelToolsPageGet({
            status: 2,
            space_id: activeSpace.id,
            system: true,
            current: 1,
            size: 999,
          })
        )
      }, 'flow.sidebar')
      if (!activeSpace?.id) return []
      const groups = (data?.content ?? []) as ModelToolsTypeResponse[]
      return groups.map((group) => normalizeToolGroup(group, t))
    },
    staleTime: 0,
    gcTime: 0,
  })

  const toolTemps = useMemo<ToolTreeItem[]>(() => {
    if (!toolTempData) return []
    return toolTempData.reduce<ToolTreeItem[]>((list, temp) => {
      // 这几个产品说先不用
      if (['时间', '计算器', '代码执行器'].includes(temp.name)) return list
      list.push(getToolTree(temp))
      return list
    }, [])
  }, [toolTempData])

  const [expand, setExpand] = useState(true)
  const [querySearch, setQuerySearch] = useState('')
  const templateList = useMemo(() => tempData ?? [], [tempData])
  const queryTemplateList = useMemo(
    () => selectQueryOperatorTemplates(templateList),
    [templateList]
  )

  const queryNodeSections = useMemo(() => {
    const dbgptNodes = queryTemplateList
    const filtered = querySearch
      ? dbgptNodes.filter(
          (n) =>
            n.name.toLowerCase().includes(querySearch.toLowerCase()) ||
            (n.description ?? '')
              .toLowerCase()
              .includes(querySearch.toLowerCase())
        )
      : dbgptNodes

    const buildGroups = (
      nodes: WorkflowTemplateNode[],
      kind: string
    ): QueryNodeGroup[] => {
      const byKind = nodes.filter(
        (n) => n.nodeKind === kind || (!n.nodeKind && kind === 'operator')
      )
      const categoryMap = new Map<string, WorkflowTemplateNode[]>()
      for (const node of byKind) {
        const cat = node.category ?? 'common'
        if (!categoryMap.has(cat)) categoryMap.set(cat, [])
        categoryMap.get(cat)!.push(node)
      }
      return Array.from(categoryMap.entries()).map(([cat, catNodes]) => ({
        key: `${kind}-${cat}`,
        name: t(`dbgpt_category_${cat}`),
        nodes: catNodes,
      }))
    }

    const allowedOperators = filtered.filter(
      (n) =>
        (n.nodeKind === 'operator' || !n.nodeKind) &&
        ALLOWED_OPERATOR_TYPES.has(n.type)
    )

    return buildGroups(allowedOperators, 'operator')
  }, [querySearch, queryTemplateList, t])

  const handleLoadTools = (_value: string) => undefined

  function onDragStart(
    event: DragEvent<HTMLDivElement>,
    data: SidebarClickPayload
  ) {
    // start drag event
    const crt = event.currentTarget.cloneNode(true) as HTMLDivElement
    crt.style.position = 'absolute'
    crt.style.width = '238px'
    crt.style.top = '-500px' // 移出可视区
    crt.style.left = '-500px'
    crt.classList.add('cursor-dragging')
    document.body.appendChild(crt)
    event.dataTransfer.setDragImage(crt, 10, 10) // 影子
    event.dataTransfer.setData('flownodedata', JSON.stringify(data))
  }

  return (
    <div
      className={`${dropdown ? 'relative' : 'absolute'} z-40 h-full w-[264px] max-w-[264px] shrink-0 transition-transform ${expand ? 'p-2' : 'translate-x-[-264px] py-2'}`}
    >
      <div className='bg-background h-full rounded-2xl p-2 shadow-md'>
        {/* tab */}
        <Tabs
          defaultValue='base'
          className='h-full'
          onValueChange={handleLoadTools}
        >
          <div className='flex gap-1'>
            <TabsList className='border-border flex h-[40px] w-full flex-nowrap justify-between gap-4 overflow-visible rounded-none border-b bg-transparent p-0 px-2'>
              <TabsTrigger
                value='base'
                className='-mb-[1px] rounded-none border-b-[2px] border-transparent bg-transparent px-1 py-2 text-[14px] text-[#5f6873] shadow-none data-[state=active]:border-[#165dff] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#165dff] data-[state=active]:shadow-none'
              >
                {t('basicNodes')}
              </TabsTrigger>
              <TabsTrigger
                value='tool'
                className='-mb-[1px] rounded-none border-b-[2px] border-transparent bg-transparent px-1 py-2 text-[14px] text-[#5f6873] shadow-none data-[state=active]:border-[#165dff] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#165dff] data-[state=active]:shadow-none'
              >
                {t('toolNodes')}
              </TabsTrigger>
              <TabsTrigger
                value='query'
                className='-mb-[1px] rounded-none border-b-[2px] border-transparent bg-transparent px-1 py-2 text-[14px] text-[#5f6873] shadow-none data-[state=active]:border-[#165dff] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#165dff] data-[state=active]:shadow-none'
              >
                {t('queryNodes')}
              </TabsTrigger>
            </TabsList>
            {!dropdown && (
              <Button
                size='icon'
                variant='secondary'
                className={`${expand ? 'right-[-30px]' : 'right-[-46px]'} border-border bg-background-main-content absolute top-2 size-8 rounded-full border`}
                onClick={() => setExpand(!expand)}
              >
                <ListVideo className={`size-4 ${expand ? 'rotate-180' : ''}`} />
              </Button>
            )}
          </div>
          {/* base */}
          <TabsContent value='base'>
            <TooltipProvider delayDuration={100}>
              {nodeTemps.map((item) => (
                <Tooltip key={item.type}>
                  <TooltipTrigger className='block w-full'>
                    <div
                      key={item.type}
                      className={`flex cursor-pointer items-center gap-2 rounded-sm border border-transparent p-2 hover:border-gray-200 dark:hover:border-gray-800`}
                      onMouseEnter={(event) => {
                        // 如果正在拖拽，不移除hover样式
                        if (
                          !event.currentTarget.classList.contains(
                            'border-gray-200'
                          )
                        ) {
                          event.currentTarget.classList.add('bg-muted')
                        }
                      }}
                      onMouseLeave={(event) => {
                        event.currentTarget.classList.remove('bg-muted')
                      }}
                      draggable={!dropdown}
                      onDragStart={(event) => {
                        onDragStart(event, {
                          type: item.type,
                          node: templateList.find(
                            (tmp) => tmp.type === item.type
                          ),
                        })
                      }}
                      onDragEnd={(event) => {
                        document.body.removeChild(
                          document.getElementsByClassName('cursor-dragging')[0]
                        )
                      }}
                      onClick={() =>
                        dropdown &&
                        onClick({
                          type: item.type,
                          node: templateList.find(
                            (tmp) => tmp.type === item.type
                          ),
                        })
                      }
                    >
                      {item.icon}
                      <span className='text-sm'>{item.name}</span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side='right'>
                    <div className='max-w-96 text-left break-all whitespace-normal'>
                      {item.desc}
                    </div>
                  </TooltipContent>
                </Tooltip>
              ))}
            </TooltipProvider>
          </TabsContent>
          {/* tool */}
          <TabsContent
            value='tool'
            className='nowheel relative h-[calc(100vh-10rem)] max-w-44 overflow-y-auto'
          >
            <Accordion type='multiple' className='w-full'>
              <TooltipProvider delayDuration={100}>
                {toolTemps.map((temp, index) => (
                  <ToolItem
                    key={temp.id ?? `${temp.name}-${index}`}
                    temp={temp}
                    index={index}
                    dropdown={dropdown}
                    onDragStart={onDragStart}
                    onClick={(type, tool_key) => {
                      let node: ToolTreeNode | undefined
                      toolTemps.some((temp) => {
                        node = temp.children.find(
                          (node) => node.tool_key === tool_key
                        )
                        return node
                      })
                      onClick({ type, node })
                    }}
                  />
                ))}
              </TooltipProvider>
            </Accordion>
          </TabsContent>
          {/* query */}
          <TabsContent
            value='query'
            className='nowheel flex h-[calc(100vh-10rem)] w-full flex-col gap-3 overflow-y-auto'
          >
            <div className='bg-layout mt-2 flex h-8 shrink-0 items-center gap-2 rounded-[4px] px-2'>
              <svg
                width='14'
                height='14'
                viewBox='0 0 24 24'
                fill='none'
                stroke='#999'
                strokeWidth='2'
                strokeLinecap='round'
                strokeLinejoin='round'
              >
                <circle cx='11' cy='11' r='8' />
                <path d='m21 21-4.3-4.3' />
              </svg>
              <input
                className='text-foreground flex-1 bg-transparent text-sm leading-none outline-none placeholder:text-[#999]'
                placeholder={t('searchQueryNodes')}
                value={querySearch}
                onChange={(e) => setQuerySearch(e.target.value)}
              />
            </div>
            {queryNodeSections.length > 0 && (
              <div className='flex flex-col gap-2'>
                <span className='text-text-hint px-1 text-[13px] font-medium'>
                  {t('dbgptOperators')}
                </span>
                <Accordion
                  type='multiple'
                  defaultValue={[]}
                  className='flex w-full flex-col gap-2'
                >
                  {queryNodeSections.map((group: QueryNodeGroup) => (
                    <AccordionItem
                      key={group.key}
                      value={group.key}
                      className='border-border bg-background-main-content/60 flex flex-col overflow-hidden rounded-[6px] border border-b-0! p-0'
                    >
                      <AccordionTrigger className='flex w-full items-center justify-between px-2 py-2 hover:no-underline [&[data-state=open]>svg]:rotate-180'>
                        <div className='flex items-center gap-1'>
                          <span className='text-text-regular text-[14px] font-normal'>
                            {group.name}
                          </span>
                        </div>
                        <div className='flex h-6 min-w-6 shrink-0 items-center justify-center rounded-[27px] bg-[#00b42a] px-1 text-[14px] font-bold text-white'>
                          {group.nodes.length}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className='p-2 pt-0 pb-2'>
                        <div className='flex flex-col gap-2'>
                          {group.nodes.map((node: WorkflowTemplateNode) => (
                            <Tooltip key={node.id}>
                              <TooltipTrigger className='block w-full'>
                                <div
                                  className='hover:border-border hover:bg-muted flex cursor-pointer items-center gap-2 rounded border border-transparent p-2'
                                  draggable={!dropdown}
                                  onDragStart={(event) => {
                                    onDragStart(event, {
                                      type: node.type,
                                      node,
                                    })
                                  }}
                                  onDragEnd={() => {
                                    const dragElement =
                                      document.getElementsByClassName(
                                        'cursor-dragging'
                                      )[0]
                                    if (dragElement) {
                                      document.body.removeChild(dragElement)
                                    }
                                  }}
                                  onClick={() =>
                                    dropdown &&
                                    onClick({ type: node.type, node })
                                  }
                                >
                                  <div className='border-primary/10 bg-primary/10 relative flex h-[40px] w-[40px] shrink-0 items-center justify-center overflow-hidden rounded border'>
                                    <NodeLogo
                                      type={node.type}
                                      category={node.category}
                                      className='flex h-6 w-6 items-center justify-center rounded-[4px] p-0'
                                    />
                                  </div>
                                  <div className='flex min-w-0 flex-col text-left'>
                                    <span className='text-foreground truncate text-[14px] leading-normal font-medium'>
                                      {node.name}
                                    </span>
                                    <span className='text-text-regular line-clamp-2 text-[13px] leading-normal'>
                                      {node.description}
                                    </span>
                                  </div>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent side='right'>
                                <div className='max-w-96 text-left break-all whitespace-normal'>
                                  {node.description}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
