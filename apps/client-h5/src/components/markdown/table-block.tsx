import { Download } from 'lucide-react'
import { useMemo, useRef, type ComponentPropsWithoutRef } from 'react'
import { useTranslation } from 'react-i18next'
import * as XLSX from 'xlsx'

import { formatDate } from '@/lib/utils'

type TableBlockProps = ComponentPropsWithoutRef<'table'>

export default function TableBlock({
  children,
  ...props
}: TableBlockProps) {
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

  return (
    <div className="py-1 atai-mkdown">

      <div className="flex items-center py-1 justify-end">
        <button
          className="code-block-modal-button"
          onClick={handleExport}
          type="button"
        >
          <Download size={16} />
          {t('uploadFile.download')}
        </button>
      </div>

      <div className="atai-mkdown-table-wrapper">
        <table ref={tableRef} {...props}>
          {children}
        </table>
      </div>
    </div>
  )
}
