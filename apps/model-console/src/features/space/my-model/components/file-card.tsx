import SvgIcon from "@/components/common/svg-icon"
import { formatFileSize } from "./utils"
import type { useTranslation } from "react-i18next"
import type { SquareModelDetailVO } from "@/servers"
type DetailFileItem = NonNullable<
  SquareModelDetailVO['modelFileDetail']
>[number]
type FileCardProps = {
  file: DetailFileItem
  validTimeText: string
  t: ReturnType<typeof useTranslation>['t']
  onRemove: Function,
}

export function FileCard({ file, validTimeText, t, onRemove }: FileCardProps) {
  return (
    <div className='rounded-md bg-[#f6f8fa] dark:bg-layout px-4 py-3 flex justify-between'>
      <div className='flex items-start gap-3 flex-1 overflow-hidden'>
        <div className='bg-background flex size-10 shrink-0 items-center justify-center rounded-[2px]'>
          <SvgIcon name='text' className='size-8 text-[#C0C7D1]' />
        </div>
        <div className='min-w-0 flex-1 overflow-hidden'>
          <div
            className='text-text-primary truncate text-[15px] font-[500]'
            title={file.filename || '-'}
          >
            {file.filename || '-'}
          </div>
          <div className='text-text-regular mt-1 text-[13px] truncate'>
            {formatFileSize(file.byteSize)} · {validTimeText}
          </div>
        </div>
      </div>
      <div className='mt-4 space-y-2 text-sm cursor-pointer' onClick={() => { onRemove?.() }}>
        <SvgIcon name='remove' className='size-5 text-[#999] hover:text-primary'></SvgIcon>
      </div>
    </div>
  )
}
