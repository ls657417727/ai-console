import type { AISQLLogSQLItem } from '@/servers'
import EmptyComp from '@/components/common/empty-comp'
import {
  Button,
  ScrollArea,
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from '@gce/ui'
import { AlertTriangle, Copy, X } from 'lucide-react'

type MathLogWarningRecordDialogProps = {
  open: boolean
  records: AISQLLogSQLItem[]
  setOpen: (open: boolean) => void
}

/**
 * 预警记录弹窗。
 */
export function WarningRecordDialog({
  open,
  records,
  setOpen,
}: MathLogWarningRecordDialogProps) {
  const hasRecords = records.length > 0

  /**
   * 复制 SQL 文本到剪贴板。
   * @param sqlText SQL 原文。
   */
  async function handleCopySql(sqlText: string) {
    if (!navigator.clipboard?.writeText || !sqlText.trim()) {
      return
    }

    await navigator.clipboard.writeText(sqlText)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side='right'
        overlayProps={{ className: 'bg-black/50' }}
        className='h-full w-[560px] max-w-[560px] border-l border-[#E1E3EF] bg-white p-0 sm:max-w-[560px] [&>button]:hidden'
      >
        <div className='flex h-full flex-col'>
          <div className='flex items-center justify-between px-6 py-6'>
            <SheetTitle className='text-[20px] leading-[1] font-medium text-[#22262B]'>
              预警记录
            </SheetTitle>
            <SheetClose asChild>
              <Button
                variant='ghost'
                className='h-6 w-6 rounded-[4px] p-0 text-[#818A95] hover:bg-transparent hover:text-[#5F6873]'
              >
                <X className='h-4 w-4' />
              </Button>
            </SheetClose>
          </div>

          <div className='h-px bg-[#E1E3EF]' />

          <ScrollArea className='min-h-0 flex-1'>
            {!hasRecords ? (
              <div className='px-[48px] py-8'>
                <EmptyComp
                  title='暂无预警记录'
                  description='NO WARNING RECORDS'
                  className='rounded-[8px] border border-[#E1E3EF] bg-white'
                />
              </div>
            ) : (
              <div className='px-[29px] py-8'>
                <div className='space-y-8 pr-2'>
                  {records.map((record, recordIndex) => (
                    <div
                      key={String(record.id || recordIndex)}
                      className='relative pl-6'
                    >
                      <span className='absolute left-0 top-[9px] size-[10px] rounded-full border border-[#999] bg-white' />
                      {recordIndex < records.length - 1 ? (
                        <span className='absolute left-[4px] top-[21px] h-[calc(100%+22px)] border-l border-dashed border-[#999]' />
                      ) : null}

                      <div className='flex items-start gap-2'>
                        <AlertTriangle className='mt-[2px] h-4 w-4 text-[#FC8800]' />
                        <div className='min-w-0'>
                          <p className='text-[16px] leading-[1] font-medium text-[#22262B]'>
                            {record.logType || '-'}
                          </p>
                          <p className='mt-2 text-[14px] leading-[1] text-[#5F6873]'>
                            {record.createdTime || '-'}
                          </p>
                        </div>
                      </div>

                      <div className='relative mt-3 overflow-hidden rounded-[8px] border-2 border-black bg-[linear-gradient(86.94deg,#090B0D_3.13%,#000000_98.32%)] p-6'>
                        <div className='pointer-events-none absolute inset-y-0 right-0 w-[48%] bg-[linear-gradient(270deg,rgba(0,195,255,0.45)_0%,rgba(0,195,255,0)_78%)]' />
                        <button
                          type='button'
                          aria-label='复制 SQL'
                          className='absolute top-3 right-3 z-10 rounded-[4px] p-1 text-[rgba(255,255,255,0.75)] transition hover:bg-white/10 hover:text-white'
                          onClick={async () => {
                            try {
                              await handleCopySql(record.executedSql || '')
                            } catch {
                              // 忽略剪贴板权限异常，避免影响主流程浏览。
                            }
                          }}
                        >
                          <Copy className='h-3.5 w-3.5' />
                        </button>
                        <pre className='relative z-[1] overflow-auto whitespace-pre-wrap break-words font-mono text-[14px] leading-[1.65] text-[rgba(255,255,255,0.8)]'>
                          {record.executedSql || '-'}
                        </pre>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </ScrollArea>
        </div>
      </SheetContent>
    </Sheet>
  )
}
