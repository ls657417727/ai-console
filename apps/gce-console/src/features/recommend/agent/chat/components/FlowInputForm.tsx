import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@gce/ui'
import MultiSelect from '@/components/common/multi'
import { useToast } from '@/hooks/use-toast'
import { workflowUploadPost } from '@/servers'
import type { InputFormItem, InputFormSchema } from '@/features/space/build/flow/FlowChat/chat-type'

type FormFieldValue = string | string[]

type FormFieldState = {
  key: string
  type: string
  label: string
  fileName: string
  value: FormFieldValue
}

const FILE_TYPES = {
  ALL: ['.PNG', '.JPEG', '.JPG', '.BMP', '.PDF', '.TXT', '.MD', '.HTML', '.XLS', '.XLSX', '.CSV', '.DOC', '.DOCX', '.PPT', '.PPTX'],
  IMAGE: ['.PNG', '.JPEG', '.JPG', '.BMP'],
  FILE: ['.PDF', '.TXT', '.MD', '.HTML', '.XLS', '.XLSX', '.CSV', '.DOC', '.DOCX', '.PPT', '.PPTX'],
}

const uploadFile = async (file: File): Promise<string> => {
  const { data, error } = await workflowUploadPost(
    { file } as Parameters<typeof workflowUploadPost>[0],
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    }
  )
  const payload = data as Record<string, unknown> | undefined
  const nestedPayload = payload?.data as Record<string, unknown> | undefined
  const shareFilePath = [payload?.shareFilePath, nestedPayload?.shareFilePath].find(
    (item): item is string => typeof item === 'string' && item.length > 0
  )

  if (error || !shareFilePath) {
    throw new Error('File upload failed')
  }
  return shareFilePath
}

export default function FlowInputForm({ data }: { data: InputFormSchema }) {
  const { t } = useTranslation('flow')
  const { message } = useToast()
  const [multiVal, setMultiVal] = useState<Record<string, string[]>>({})

  const formDataRef = useRef<Record<string, FormFieldState>>(
    data.value.reduce<Record<string, FormFieldState>>((map, item) => {
      map[item.key] = {
        key: item.key,
        type: item.type,
        label: item.value,
        fileName: '',
        value: '',
      }
      return map
    }, {})
  )

  const handleChange = (item: InputFormItem, value: FormFieldValue) => {
    if (item.type === 'file') {
      formDataRef.current[item.key].value = Array.isArray(value) ? value : [value]
    } else {
      formDataRef.current[item.key].value = value
    }
  }

  const updateFileName = (item: InputFormItem, fileName: string | string[]) => {
    formDataRef.current[item.key].fileName = Array.isArray(fileName)
      ? fileName.join(',')
      : fileName
  }

  const handleUpload = async (item: InputFormItem, files: FileList | null) => {
    if (!files || !files.length) return
    const list = Array.from(files)
    try {
      const results = await Promise.all(list.map((file) => uploadFile(file)))
      updateFileName(item, list.map((file) => file.name))
      handleChange(item, results)
    } catch {
      message({ variant: 'error', description: t('chat.fileUploadFailed', { name: list[0].name }) })
    }
  }

  const submit = () => {
    const valuesObject: Record<string, FormFieldValue> = {}
    let stringObject = ''
    const errors: string[] = []

    Object.keys(formDataRef.current).forEach((key: string) => {
      const fieldData = formDataRef.current[key]
      const required = data.value.find((item) => item.key === key)?.required
      if (required && !fieldData.value) {
        errors.push(t('report.requiredField', { label: fieldData.label }))
      }
      valuesObject[key] = fieldData.value
      stringObject += `${fieldData.label}:${fieldData.type === 'file' ? fieldData.fileName : fieldData.value}\n`
    })

    if (errors.length) {
      return message({ description: errors, variant: 'warning' })
    }
    const event = new CustomEvent('inputFormEvent', {
      detail: {
        data: valuesObject,
        msg: stringObject,
      },
    })
    document.dispatchEvent(event)
  }

  return (
    <div className="rounded-lg border border-black/5 bg-white/95 p-4 dark:border-white/10 dark:bg-black/40">
      <div className="space-y-3">
        {data.value.map((item) => {
          const acceptKey = (item.file_type || 'ALL').toUpperCase() as keyof typeof FILE_TYPES
          return (
            <div key={item.key} className="space-y-2 text-sm text-[#1F2532] dark:text-white/80">
              <div className="flex items-center gap-2 text-[13px] font-medium">
                {item.required && <span className="text-red-500">*</span>}
                {item.value}
              </div>
              {item.type === 'text' && (
                <textarea
                  rows={3}
                  className="w-full rounded-sm border border-black/10 bg-[#F7F9FC] px-3 py-2 text-sm outline-none focus:border-[#7AA2FF] dark:border-white/15 dark:bg-black/30 dark:text-white"
                  onChange={(e) => handleChange(item, e.target.value)}
                />
              )}
              {item.type === 'select' && (
                item.multiple ? (
                  <MultiSelect
                    multiple
                    value={multiVal[item.key] || []}
                    options={(item.options || []).map((opt) => ({ label: opt.text, value: opt.text }))}
                    placeholder={t('selectPlaceholder')}
                    onChange={(val: string[]) => {
                      setMultiVal((prev) => ({ ...prev, [item.key]: val }))
                      handleChange(item, val.join(','))
                    }}
                  />
                ) : (
                  <Select onValueChange={(val) => handleChange(item, val)}>
                    <SelectTrigger>
                      <SelectValue placeholder="" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {(item.options || []).map((opt) => (
                          <SelectItem key={opt.text} value={opt.text}>
                            {opt.text}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                )
              )}
              {item.type === 'file' && (
                <label className="flex flex-col gap-2 rounded-sm border border-dashed border-[#CBD5FF] bg-[#F7F9FF] px-3 py-2 text-xs text-[#4B5565] dark:border-white/20 dark:bg-white/5 dark:text-white/70">
                  <span>{t('report.fileRequired')}</span>
                  <input
                    type="file"
                    multiple={item.multiple}
                    accept={(FILE_TYPES[acceptKey] || FILE_TYPES.ALL).join(',')}
                    onChange={(e) => handleUpload(item, e.target.files)}
                  />
                </label>
              )}
            </div>
          )
        })}
      </div>
      <Button className="mt-4 w-full" onClick={submit}>
        {t('report.start')}
      </Button>
    </div>
  )
}
