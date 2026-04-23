import { Download, DownloadIcon } from 'lucide-react'
import {
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
  type ComponentPropsWithoutRef,
} from 'react'
import { useTranslation } from 'react-i18next'
import * as XLSX from 'xlsx'

import { formatDate } from '@/lib/utils'
import SectionTitle from '@gce/ui/custom/section-title'
import { Button, cn } from '@gce/ui'

type TableBlockProps = ComponentPropsWithoutRef<'table'> & { hideDownload?: boolean }

export type TableBlockRef = {
  handleExport: () => void
}

const TableBlock = forwardRef<TableBlockRef, TableBlockProps>(function TableBlock({
  children,
  title = '',
  hideDownload = false,
  ...props
}, ref) {
  const tableRef = useRef<HTMLTableElement>(null)
  const { t } = useTranslation()

  const suggestedFileName = useMemo(
    () => `Table_${formatDate(new Date(), 'YYYYMMDD_HHmm')}.xlsx`,
    []
  )

  const handleExport = () => {
    const table = tableRef.current
    if (!table) return

    const inputFileName = window.prompt(
      t('common.inputFileName'),
      suggestedFileName
    )
    if (!inputFileName) return

    const fileName = inputFileName.toLowerCase().endsWith('.xlsx')
      ? inputFileName
      : `${inputFileName}.xlsx`

    const workbook = XLSX.utils.table_to_book(table, {
      sheet: 'Sheet1',
      raw: true,
    })

    XLSX.writeFile(workbook, fileName, { compression: true })
  }

  useImperativeHandle(ref, () => ({
    handleExport,
  }))

  return (
    <div className="atai-mkdown max-w-full!">
      {!hideDownload && <div className="flex items-center py-1 justify-between h-11 code-block-modal bg-muted">
        {<span className='code-block-modal-span'>{title || 'table'}</span>}
        <Button
          variant='ghost'
          size='icon'
          className="code-block-modal-button"
          onClick={handleExport}
          type="button"
        >
          <DownloadIcon size={16} />
          {/* {t('uploadFile.download')} */}
        </Button>
      </div>}


      <div className="atai-mkdown-table-wrapper">
        <table ref={tableRef} {...props}>
          {children}
        </table>
      </div>
    </div>
  )
})

export default TableBlock
