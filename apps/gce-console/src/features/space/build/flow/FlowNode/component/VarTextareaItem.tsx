import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import VarInput from "./VarInput";
import type { NodeParamWithValue, ValidateRegistrar, VarLabelMap, VarValidateRegistrar } from "./types";

type VarTextareaValue = string;

type VarTextareaParam = NodeParamWithValue<VarTextareaValue> & {
  varZh?: VarLabelMap;
  desc?: string;
};

type VarTextareaItemProps = {
  nodeId: string;
  data: VarTextareaParam;
  onChange: (value: VarTextareaValue) => void;
  onValidate: ValidateRegistrar;
  onVarEvent?: VarValidateRegistrar;
};

export default function VarTextareaItem({ nodeId, data, onChange, onValidate, onVarEvent }: VarTextareaItemProps) {
  const [error, setError] = useState(false)
  const { t } = useTranslation('flow')

  useEffect(() => {
    data.required && onValidate(() => {
      if (!data.value.trim()) {
        setError(true)
        return data.label + ' ' + t('required')
      }
      setError(false)
      return false
    })
    return () => onValidate(() => false)
  }, [data.value])

  return (
    <div className='node-item mb-4 nodrag' data-key={data.key}>
      {/* <Label className='atai-label'>
                {data.required && <span className="text-red-500">*</span>}
                {data.label}
            </Label> */}
      <VarInput
        itemKey={data.key}
        nodeId={nodeId}
        flowNode={data}
        placeholder={data.placeholder}
        error={error}
        value={data.value}
        onChange={onChange}
        onVarEvent={onVarEvent}
      >
      </VarInput>
      <p className="atai-label text-xs">{data.desc}</p>
    </div>
  );
}
