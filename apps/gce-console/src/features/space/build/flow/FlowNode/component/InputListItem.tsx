import { Label, QuestionTooltip } from "@gce/ui";
import { generateUUID } from "@/lib/flowCompatible";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import InputList from "@/components/common/input-list";
import type { NodeParamWithValue } from "./types";

type InputListValueItem = string;
type InputListDictItem = { key: string; value: string };
type InputListValue = InputListValueItem[] | InputListDictItem[];

type InputListItemProps = {
  data: NodeParamWithValue<InputListValue>;
  dict?: boolean;
  onChange: (value: InputListValue) => void;
};

export default function InputListItem({ data, dict = false, onChange }: InputListItemProps) {
  const { t } = useTranslation('flow');

  const value = useMemo<InputListValue>(() => {
    if (dict) {
      const list = [...((data.value as InputListDictItem[]) || [])];
      const lastItem = list[list.length - 1];
      if (!lastItem || lastItem.value !== '') {
        list.push({ key: generateUUID(6), value: '' });
      }
      return list;
    }
    const list = [...((data.value as InputListValueItem[]) || [])];
    const lastItem = list[list.length - 1];
    if (!lastItem || lastItem !== '') {
      list.push('');
    }
    return list;
  }, [data.value, dict]);

  return <div className='node-item mb-4'>
    <Label className="flex items-center atai-label">
      {data.label}
      {data.help && <QuestionTooltip content={data.help} />}
    </Label>
    <div className="nowheel nodrag overflow-y-auto max-h-52 mt-2">
      <InputList
        dict={dict}
        rules={[{ maxLength: 50, message: t('maxLength50') }]}
        value={value}
        onChange={(val: InputListValue) => {
          if (dict) {
            onChange((val as InputListDictItem[]).slice(0, -1));
            return;
          }
          onChange((val as InputListValueItem[]).slice(0, -1));
        }}
        placeholder={data.placeholder || ''}
      ></InputList>
    </div>
  </div>
};
