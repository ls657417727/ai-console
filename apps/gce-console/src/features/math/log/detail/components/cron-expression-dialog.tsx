import { useEffect, useMemo, useState } from 'react'
import {
  Button,
  Dialog,
  DialogContent,
  Input,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@gce/ui'
import { X } from 'lucide-react'
import {
  MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS,
  MATH_LOG_DETAIL_CRON_DIALOG_TAB_ITEMS,
} from '../../enums'
import type {
  CronExpressionDialogProps,
  MathLogDetailCronDialogState,
  MathLogDetailCronPreviewItem,
} from '../../type'
import {
  getMathLogDetailCronDescription,
  getMathLogDetailCronDialogInitialState,
  getMathLogDetailCronExpression,
  getMathLogDetailCronPreviewItems,
  getMathLogDetailCronRecentRunTimes,
  getMathLogDetailCronSpecificOptions,
  getMathLogDetailCronTabLabel,
  getMathLogDetailCronWildcardText,
} from '../utils'

/**
 * Cron 预览单元，用于展示每个时间位的当前值。
 */
function CronPreviewCell({ item }: { item: MathLogDetailCronPreviewItem }) {
  return (
    <div className='flex flex-1 flex-col gap-2'>
      <span className='text-center text-[14px] leading-none text-[#22262B]'>{item.label}</span>
      <div className='flex h-8 items-center justify-center rounded-[4px] border border-[#E1E3EF] bg-white px-2'>
        <span className='text-[14px] leading-none font-medium text-[#5F6873]'>
          {item.value || '-'}
        </span>
      </div>
    </div>
  )
}

/**
 * Cron 表达式弹窗，用于辅助生成定时任务表达式。
 */
export function CronExpressionDialog({
  open,
  setOpen,
  onConfirm,
}: CronExpressionDialogProps) {
  const [cronDialogState, setCronDialogState] = useState<MathLogDetailCronDialogState>(() =>
    getMathLogDetailCronDialogInitialState()
  )

  const activeTabLabel = useMemo(() => {
    return getMathLogDetailCronTabLabel(cronDialogState.activeTab)
  }, [cronDialogState.activeTab])

  const previewItems = useMemo<MathLogDetailCronPreviewItem[]>(() => {
    return getMathLogDetailCronPreviewItems(cronDialogState)
  }, [cronDialogState])

  const cronExpression = useMemo(() => {
    return getMathLogDetailCronExpression(cronDialogState)
  }, [cronDialogState])

  const cronDescription = useMemo(() => {
    return getMathLogDetailCronDescription(cronDialogState)
  }, [cronDialogState])

  const recentRunTimes = useMemo(() => {
    return getMathLogDetailCronRecentRunTimes(cronDialogState)
  }, [cronDialogState])

  const specificOptions = useMemo(() => {
    return getMathLogDetailCronSpecificOptions()
  }, [])

  useEffect(() => {
    if (!open) {
      return
    }
    setCronDialogState(getMathLogDetailCronDialogInitialState())
  }, [open])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        close={false}
        className='w-[700px] max-w-[700px] overflow-hidden rounded-[12px] border-none p-0'
      >
        <div className='flex items-center justify-between bg-[linear-gradient(180deg,#EBF0FF_0%,#FFFFFF_100%)] px-6 py-6'>
          <h3 className='text-[20px] leading-none font-medium text-[#22262B]'>Cron表达式</h3>
          <Button
            variant='ghost'
            className='h-6 w-6 p-0 text-[#999999] hover:bg-transparent hover:text-[#5F6873]'
            onClick={() => {
              setOpen(false)
            }}
          >
            <X className='h-4 w-4' />
          </Button>
        </div>

        <div className='border-t border-[#E1E3EF] bg-white px-6 py-6'>
          <div className='flex max-h-[620px] flex-col gap-6 overflow-auto pr-1'>
            <div className='flex flex-col gap-4'>
              <div className='flex items-center gap-2'>
                <span className='h-4 w-[3px] rounded-[4px] bg-[#165DFF]' />
                <span className='text-[16px] leading-none font-medium text-[#22262B]'>配置</span>
              </div>

              <Tabs
                value={cronDialogState.activeTab}
                onValueChange={(value) => {
                  setCronDialogState((previousState) => ({
                    ...previousState,
                    activeTab: value as MathLogDetailCronDialogState['activeTab'],
                  }))
                }}
              >
                <TabsList className='h-auto w-full justify-start gap-2 rounded-[4px] bg-[#F6F8FA] p-1'>
                  {MATH_LOG_DETAIL_CRON_DIALOG_TAB_ITEMS.map((item) => (
                    <TabsTrigger
                      key={item.value}
                      value={item.value}
                      className='rounded-[4px] px-4 py-1 text-[16px] leading-none text-[#5F6873] data-[state=active]:bg-white data-[state=active]:font-medium data-[state=active]:text-[#165DFF]'
                    >
                      {item.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              <RadioGroup
                value={cronDialogState.mode}
                onValueChange={(value) => {
                  setCronDialogState((previousState) => ({
                    ...previousState,
                    mode: value as MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS,
                  }))
                }}
                className='space-y-3'
              >
                <div className='flex items-center gap-2 py-[6px]'>
                  <RadioGroupItem
                    id='cron-mode-wildcard'
                    value={MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.WILDCARD}
                  />
                  <label
                    htmlFor='cron-mode-wildcard'
                    className='text-[14px] leading-none text-[#22262B]'
                  >
                    {getMathLogDetailCronWildcardText(cronDialogState.activeTab)}
                  </label>
                </div>

                <div className='flex items-center gap-2 py-[6px]'>
                  <RadioGroupItem
                    id='cron-mode-range'
                    value={MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.RANGE}
                  />
                  <label
                    htmlFor='cron-mode-range'
                    className='text-[14px] leading-none text-[#22262B]'
                  >
                    周期从
                  </label>
                  <div className='w-[100px] shrink-0'>
                    <Input
                      type='number'
                      min={0}
                      max={59}
                      value={cronDialogState.rangeStart}
                      className='h-8 border-[#E1E3EF] text-center text-[14px] text-[#22262B]'
                      onChange={(event) => {
                        setCronDialogState((previousState) => ({
                          ...previousState,
                          rangeStart: event.target.value,
                        }))
                      }}
                    />
                  </div>
                  <span className='text-[14px] leading-none text-[#22262B]'>-</span>
                  <div className='w-[100px] shrink-0'>
                    <Input
                      type='number'
                      min={0}
                      max={59}
                      value={cronDialogState.rangeEnd}
                      className='h-8 border-[#E1E3EF] text-center text-[14px] text-[#22262B]'
                      onChange={(event) => {
                        setCronDialogState((previousState) => ({
                          ...previousState,
                          rangeEnd: event.target.value,
                        }))
                      }}
                    />
                  </div>
                  <span className='text-[14px] leading-none text-[#22262B]'>{activeTabLabel}</span>
                </div>

                <div className='flex items-center gap-2 py-[6px]'>
                  <RadioGroupItem
                    id='cron-mode-interval'
                    value={MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.INTERVAL}
                  />
                  <label
                    htmlFor='cron-mode-interval'
                    className='text-[14px] leading-none text-[#22262B]'
                  >
                    从
                  </label>
                  <div className='w-[100px] shrink-0'>
                    <Input
                      type='number'
                      min={0}
                      max={59}
                      value={cronDialogState.intervalStart}
                      className='h-8 border-[#E1E3EF] text-center text-[14px] text-[#22262B]'
                      onChange={(event) => {
                        setCronDialogState((previousState) => ({
                          ...previousState,
                          intervalStart: event.target.value,
                        }))
                      }}
                    />
                  </div>
                  <span className='text-[14px] leading-none text-[#22262B]'>
                    {activeTabLabel}开始，每
                  </span>
                  <div className='w-[100px] shrink-0'>
                    <Input
                      type='number'
                      min={1}
                      max={59}
                      value={cronDialogState.intervalStep}
                      className='h-8 border-[#E1E3EF] text-center text-[14px] text-[#22262B]'
                      onChange={(event) => {
                        setCronDialogState((previousState) => ({
                          ...previousState,
                          intervalStep: event.target.value,
                        }))
                      }}
                    />
                  </div>
                  <span className='text-[14px] leading-none text-[#22262B]'>
                    {activeTabLabel}执行一次
                  </span>
                </div>

                <div className='flex items-center gap-2 py-[6px]'>
                  <RadioGroupItem
                    id='cron-mode-specific'
                    value={MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.SPECIFIC}
                  />
                  <label
                    htmlFor='cron-mode-specific'
                    className='text-[14px] leading-none text-[#22262B]'
                  >
                    指定
                  </label>
                  <Select
                    value={cronDialogState.specificValue}
                    onValueChange={(value) => {
                      setCronDialogState((previousState) => ({
                        ...previousState,
                        specificValue: value,
                      }))
                    }}
                  >
                    <div className='w-[488px] shrink-0'>
                      <SelectTrigger className='h-8 border-[#E1E3EF] text-[14px] text-[#22262B]'>
                        <SelectValue placeholder='请选择' />
                      </SelectTrigger>
                    </div>
                    <SelectContent>
                      {specificOptions.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </RadioGroup>
            </div>

            <div className='flex flex-col gap-1'>
              <p className='text-[14px] leading-none text-[#22262B]'>时间表达式预览</p>
              <div className='rounded-[4px] border border-[#E1E3EF] bg-[#F6F8FA] px-6 py-4'>
                <div className='mx-auto flex w-full max-w-[420px] gap-[10px]'>
                  {previewItems.map((item) => (
                    <CronPreviewCell key={item.id} item={item} />
                  ))}
                </div>
                <div className='mx-auto mt-4 w-full max-w-[300px]'>
                  <p className='mb-2 text-center text-[14px] leading-none text-[#22262B]'>
                    Cron 表达式
                  </p>
                  <div className='flex h-8 items-center justify-center rounded-[4px] border border-[#165DFF] bg-white px-2'>
                    <span className='text-[14px] leading-none font-medium text-[#165DFF]'>
                      {cronExpression}
                    </span>
                  </div>
                </div>
                <p className='mt-3 text-center text-[12px] leading-none text-[#5F6873]'>
                  {cronDescription}
                </p>
              </div>
            </div>

            <div className='flex flex-col gap-4'>
              <div className='flex items-center gap-2'>
                <span className='h-4 w-[3px] rounded-[4px] bg-[#165DFF]' />
                <span className='text-[16px] leading-none font-medium text-[#22262B]'>
                  最近5次运行时间
                </span>
              </div>
              <div className='h-[79px] overflow-hidden rounded-[6px] border border-[#E1E3EF] p-4 overflow-y-auto'>
                <div className='space-y-1 text-[14px] leading-[20px] text-[#5F6873]'>
                  {recentRunTimes.map((item) => (
                    <p key={item}>{item}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className='border-t border-[#E1E3EF] bg-white px-6 py-4'>
          <div className='flex items-center justify-end gap-2'>
            <Button
              variant='outline'
              className='h-8 rounded-[4px] border-[#E1E3EF] px-4 text-[14px] leading-none text-[#22262B] hover:bg-white'
              onClick={() => {
                setOpen(false)
              }}
            >
              取消
            </Button>
            <Button
              variant='outline'
              className='h-8 rounded-[4px] border-[#E1E3EF] px-4 text-[14px] leading-none text-[#22262B] hover:bg-white'
              onClick={() => {
                setCronDialogState(getMathLogDetailCronDialogInitialState())
              }}
            >
              重置
            </Button>
            <Button
              type='button'
              className='h-8 rounded-[4px] bg-[#165DFF] px-4 text-[14px] leading-none text-white hover:bg-[#0E42D2]'
              onClick={() => {
                onConfirm({
                  cronExpression,
                  cronDescription,
                })
                setOpen(false)
              }}
            >
              确定
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
