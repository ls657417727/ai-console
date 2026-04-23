import { useMemo, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  assistantModelToolsPageGet,
  type ModelToolsDetailVO,
  type ModelToolsTypeResponse,
  type PageDataModelToolsTypeResponse,
} from '@/servers'
import type { RequestResult } from '@/servers/request/request'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Button,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { fetchOptionalToolsPage } from '../../utils/optional-tools-page'

const guardRequest = async <T,>(promise: Promise<RequestResult<T>>) => {
  const result = await promise
  if (result.error) throw result.error
  return result.data
}

type SelectedTool = {
  id: string
  name: string
  tool_key?: string
}

type ToolsSheetProps = {
  select: SelectedTool[]
  onSelect: (tool: SelectedTool) => void
  children: ReactNode
}

export default function ToolsSheet({
  select,
  onSelect,
  children,
}: ToolsSheetProps) {
  const [open, setOpen] = useState(false)
  const { t } = useTranslation('flow')
  const { activeSpace } = useAuth()
  const emptyToolsPage: PageDataModelToolsTypeResponse = {
    page: { total: 0, size: 0 },
    content: [],
  }

  const spaceId = activeSpace?.id
  const { data, isLoading } = useQuery<PageDataModelToolsTypeResponse>({
    queryKey: ['QueryToolsSheetKey', spaceId],
    enabled: open && !!spaceId,
    queryFn: () => {
      return fetchOptionalToolsPage(async () => {
        if (!spaceId) {
          return emptyToolsPage
        }
        return guardRequest(
          assistantModelToolsPageGet({
            status: 2,
            space_id: spaceId,
            system: true,
            current: 1,
            size: 999,
          })
        )
      }, 'flow.tools-sheet')
    },
  })

  const toolGroups = (data?.content ?? []) as ModelToolsTypeResponse[]
  const selectedKeys = useMemo(
    () => new Set(select.map((item) => item.tool_key ?? String(item.id))),
    [select]
  )

  const handleSelect = (tool: ModelToolsDetailVO) => {
    const toolKey = tool.tool_key
    if (selectedKeys.has(toolKey)) return
    onSelect({ id: toolKey, name: tool.name, tool_key: toolKey })
    setOpen(false)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent className='sm:max-w-lg'>
        <SheetHeader>
          <SheetTitle>{t('selectTool')}</SheetTitle>
        </SheetHeader>
        <div className='mt-4 max-h-[70vh] overflow-y-auto'>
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
            <Accordion type='multiple' className='w-full'>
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
                  <AccordionContent className='pb-2'>
                    {(group.children ?? []).map((tool) => {
                      const isSelected = selectedKeys.has(tool.tool_key)
                      return (
                        <div
                          key={tool.tool_key}
                          className='flex items-center justify-between gap-2 py-1'
                        >
                          <div className='flex-1 truncate text-sm'>
                            {tool.name}
                          </div>
                          <Button
                            size='sm'
                            variant={isSelected ? 'secondary' : 'outline'}
                            disabled={isSelected}
                            onClick={() => handleSelect(tool)}
                          >
                            {isSelected ? t('selected') : t('select')}
                          </Button>
                        </div>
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
