import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { BarChart3, Braces } from 'lucide-react'
import AceEditor from 'react-ace'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import {
  oneDark,
  oneLight,
} from 'react-syntax-highlighter/dist/cjs/styles/prism'
import 'ace-builds/src-noconflict/mode-json'
import 'ace-builds/src-noconflict/mode-sql'
import 'ace-builds/src-noconflict/theme-textmate'
import 'ace-builds/src-noconflict/theme-tomorrow_night'
import { useTranslation } from 'react-i18next'
import { cn, copyText } from '@/lib/utils'
import { useTheme } from '@/context/theme-provider'
import { ChatChartCard, extractChartFromEvent } from '@/components/chat-chart'
import DialogComp from '@/components/common/dialog'
import SvgIcon from '@/components/common/svg-icon'
import { useToast } from '@/hooks/use-toast'

type DashboardPannelDetailsDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  value?: unknown
  title?: string
  language?: 'json' | 'sql' | (string & {})
  editable?: boolean
  loading?: boolean
  confirmText?: string
  onConfirm?: (value: string) => void | Promise<void>
}

function stringifyContent(value: unknown, language: string) {
  if (typeof value === 'string') {
    return value
  }

  if (value === undefined || value === null) {
    return language === 'json' ? '{}' : ''
  }

  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

export default function DashboardPannelDetailsDialog({
  open,
  onOpenChange,
  value,
  title,
  language = 'json',
  editable = language === 'sql',
  loading = false,
  confirmText,
  onConfirm,
}: DashboardPannelDetailsDialogProps) {
  const { t } = useTranslation()
  const { resolvedTheme } = useTheme()
  const { message } = useToast()
  const resolvedTitle = title ?? t('page.agent.dashboard.details.title')
  const resolvedConfirmText =
    confirmText ?? t('page.agent.dashboard.details.confirm')
  const normalizedLanguage = language === 'sql' ? 'sql' : 'json'
  const initialValue = useMemo(
    () => stringifyContent(value, normalizedLanguage),
    [normalizedLanguage, value]
  )
  const chartValue = useMemo(() => extractChartFromEvent(value), [value])
  const [draftValue, setDraftValue] = useState(initialValue)
  const [expanded, setExpanded] = useState(false)
  const [viewMode, setViewMode] = useState<'json' | 'chart'>('json')

  useEffect(() => {
    if (!open) return
    setDraftValue(initialValue)
  }, [initialValue, open])

  useEffect(() => {
    if (open) return
    setExpanded(false)
    setViewMode('json')
  }, [open])

  useEffect(() => {
    if (!open || chartValue) return
    setViewMode('json')
  }, [chartValue, open])

  const isDark = resolvedTheme === 'dark'
  const isEditable = editable && normalizedLanguage === 'sql'
  const displayValue = isEditable ? draftValue : initialValue

  const handleConfirm = async () => {
    if (onConfirm) {
      await onConfirm(draftValue)
      return
    }
    onOpenChange(false)
  }

  const handleCopy = async () => {
    const success = await copyText(displayValue)
    message({
      variant: success ? 'success' : 'error',
      description: success ? t('common.copySuccess') : '复制失败',
    })
  }
  const renderActionButton = (children: ReactNode, onClick: () => void) => (
    <button
      type='button'
      className='flex size-7 items-center justify-center rounded-[4px] text-text-regular hover:bg-black/5 hover:text-text-primary dark:hover:bg-white/10'
      onClick={onClick}
    >
      {children}
    </button>
  )

  return (
    <DialogComp
      open={open} setOpen={onOpenChange}
      title={resolvedTitle}
      boxClassName='p-0'
      className={cn(
        'sm:w-[700px] h-75vh!',
        expanded &&
        '!h-[calc(100vh-48px)] !max-h-[calc(100vh-48px)] !w-[calc(100vw-48px)] !max-w-none min-[1920px]:!max-h-[calc(100vh-48px)]'
      )}
      loading={loading}
    // onSubmit={form.handleSubmit(handleSubmit)}
    >
      <div className='flex gap-2 justify-end w-full sticky pr-2 top-2 text-text-regular'>
        {chartValue &&
          renderActionButton(
            viewMode === 'chart' ? (
              <Braces className='size-4' />
            ) : (
              <BarChart3 className='size-4' />
            ),
            () =>
              setViewMode((prev) => (prev === 'chart' ? 'json' : 'chart'))
          )}
        {renderActionButton(
          <SvgIcon name='copy' className='size-5' ></SvgIcon>,
          () => {
            void handleCopy()
          }
        )}
        {renderActionButton(
          expanded ? (
            <SvgIcon name='no-fullscreen' className='size-5' ></SvgIcon>
          ) : (
            <SvgIcon name='fullscreen' className='size-5' ></SvgIcon>
          ),
          () => setExpanded((prev) => !prev)
        )}
      </div>
      <div className='min-h-0 flex-1 overflow-auto mt-[-28px]'>
        <div className='h-full overflow-auto rounded-sm bg-background '>
          {viewMode === 'chart' && chartValue ? (
            <div className='p-4'>
              <ChatChartCard chart={chartValue} hideDetails={false} />
            </div>
          ) : isEditable ? (
            <AceEditor
              mode={normalizedLanguage}
              theme={isDark ? 'tomorrow_night' : 'textmate'}
              value={draftValue}
              onChange={setDraftValue}
              width='100%'
              height='100%'
              fontSize={14}
              showPrintMargin={false}
              showGutter
              highlightActiveLine
              wrapEnabled
              setOptions={{
                tabSize: 2,
                useWorker: false,
                showLineNumbers: true,
              }}
              editorProps={{ $blockScrolling: true }}
              className='!font-mono'
            />
          ) : (
            <SyntaxHighlighter
              language={normalizedLanguage}
              style={isDark ? oneDark : oneLight}
              showLineNumbers
              wrapLongLines
              customStyle={{
                margin: 0,
                minHeight: '100%',
                fontSize: '14px',
                background: 'transparent',
                padding: '16px 20px',
              }}
              lineNumberStyle={{
                minWidth: '2.2em',
                paddingRight: '16px',
                color: isDark ? '#7D8590' : '#2B5DB9',
              }}
              codeTagProps={{
                style: {
                  fontFamily:
                    'ui-monospace, SFMono-Regular, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace',
                },
              }}
            >
              {displayValue}
            </SyntaxHighlighter>
          )}
        </div>
      </div>
    </DialogComp>
  )
}
