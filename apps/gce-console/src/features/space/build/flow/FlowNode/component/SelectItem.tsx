import { Label, QuestionTooltip, Select, SelectContent, SelectItem as SelectOption, SelectTrigger, SelectValue } from "@gce/ui"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import type { NodeParamWithValue } from "./types"

type SelectItemData = NodeParamWithValue<string> & {
  options?: { label: string; key: string }[];
};

type SelectItemProps = {
  data: SelectItemData;
  onChange: (value: string) => void;
};

export default function SelectItem({ data, onChange }: SelectItemProps) {
  const { t } = useTranslation('flow')
  const [value, setValue] = useState<string>(data.value ?? '')

  return <div className='node-item mb-4' data-key={data.key}>
    {data.label && (
      <Label className="flex items-center atai-label mb-2">
        {data.label}
        {data.help && <QuestionTooltip content={data.help} />}
      </Label>
    )}
    <Select
      value={value}
      onValueChange={(val) => {
        setValue(val)
        onChange(val)
      }}
    >
      <SelectTrigger className="nodrag">
        <SelectValue placeholder={data.placeholder ?? t('selectPlaceholder')} />
      </SelectTrigger>
      <SelectContent>
        {(data.options ?? []).map((opt) => (
          <SelectOption key={opt.key} value={opt.key}>
            {opt.label}
          </SelectOption>
        ))}
      </SelectContent>
    </Select>
  </div>
}
