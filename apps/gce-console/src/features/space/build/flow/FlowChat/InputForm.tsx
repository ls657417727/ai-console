import { Button, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@gce/ui";
import InputComponent from "./InputComponent";
import InputFileComponent from "./InputFileComponent";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileTypes } from "./ChatInput";
import MultiSelect from "@/components/common/multi";
import { useToast } from "@/hooks/use-toast";
import { type InputFormItem, type InputFormSchema } from "./chat-type";

const enum FormItemType {
  Text = 'text',
  File = 'file',
  Select = 'select'
}

type FormFieldValue = string | string[]

type FormFieldState = {
  key: string
  type: string
  label: string
  fileName: string
  value: FormFieldValue
}

const InputForm = ({ data }: { data: InputFormSchema }) => {
  const { t } = useTranslation('flow')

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
    if (item.type === FormItemType.File) {
      formDataRef.current[item.key].value = Array.isArray(value) ? value : [value]
    } else {
      formDataRef.current[item.key].value = value
    }
  }

  const updataFileName = (item: InputFormItem, fileName: string | string[]) => {
    formDataRef.current[item.key].fileName = Array.isArray(fileName)
      ? fileName.join(',')
      : fileName
  }

  const { message } = useToast()
  const submit = () => {
    const valuesObject: Record<string, FormFieldValue> = {}
    let stringObject = ""
    const errors: string[] = []

    Object.keys(formDataRef.current).forEach((key: string) => {
      const fieldData = formDataRef.current[key]
      const required = data.value.find(item => item.key === key)?.required
      if (required && !fieldData.value) {
        errors.push(t('report.requiredField', { label: fieldData.label }));
      }
      valuesObject[key] = fieldData.value
      stringObject += `${fieldData.label}:${fieldData.type === FormItemType.File ? fieldData.fileName : fieldData.value}\n`
    })

    if (errors.length) {
      return message({
        description: errors,
        variant: 'warning'
      })
    }
    const myEvent = new CustomEvent('inputFormEvent', {
      detail: {
        data: valuesObject,
        msg: stringObject
      }
    });
    document.dispatchEvent(myEvent);
  }

  const [multiVal, setMultiVal] = useState<Record<string, string[]>>({})
  return <div className="flex w-full">
    <div className="max-w-[90%] min-w-96">
      <div className="min-h-8 px-6 py-4 rounded-2xl bg-[#F5F6F8] dark:bg-[#313336]">
        {
          data.value.map((item, i) => (
            <div key={item.id} className="w-full text-sm atai-label">
              {item.required && <span className="text-red-500">*</span>}
              {item.value}
              {/* <span className="text-status-red">{item.required ? " *" : ""}</span> */}
              <div className="mb-2">
                {(() => {
                  switch (item.type) {
                    case FormItemType.Text:
                      return (
                        <InputComponent
                          type="textarea"
                          password={false}
                          maxLength={10000}
                          // value={item.value}
                          onChange={(val) => handleChange(item, val)}
                        />
                      )
                    case FormItemType.Select:
                      return (
                        item.multiple ?
                          <MultiSelect
                            multiple
                            className={''}
                            value={multiVal[item.key] || []}
                            options={
                              (item.options || []).map(el => ({
                                label: el.text,
                                value: el.text
                              }))
                            }
                            placeholder={t('selectPlaceholder')}
                            onChange={(v: string[]) => {
                              setMultiVal(prev => ({ ...prev, [item.key]: v }));
                              handleChange(item, v.join(','))
                            }}
                          >
                            {/* {children?.(reload)} */}
                          </MultiSelect>
                          : <Select onValueChange={(val) => handleChange(item, val)}>
                            <SelectTrigger>
                              <SelectValue placeholder="" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectGroup>
                                {(item.options || []).map(el => (
                                  <SelectItem key={el.text} value={el.text}>
                                    {el.text}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                      )
                    case FormItemType.File: {
                      const fileTypeKey = (item.file_type || 'ALL').toUpperCase() as keyof typeof FileTypes
                      return (
                        <InputFileComponent
                          isSSO
                          disabled={false}
                          placeholder={t('report.fileRequired')}
                          value={''}
                          multiple={item.multiple}
                          onChange={(name) => updataFileName(item, name)}
                          // fileTypes={FileTypes[item.file_type.toUpperCase()]}
                          suffixes={FileTypes[fileTypeKey] || FileTypes.ALL}
                          onFileChange={(val) => handleChange(item, val)}
                        />
                      )
                    }
                    default:
                      return null
                  }
                })()}
              </div>
            </div>
          ))
        }
        <Button size="sm" className="w-full" onClick={submit}>{t('report.start')}</Button>
      </div>
    </div>
  </div>
};

export default InputForm
