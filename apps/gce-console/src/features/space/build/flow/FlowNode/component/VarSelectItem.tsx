import { Badge, Label, QuestionTooltip } from "@gce/ui";
import { isVarInFlow } from "@/lib/flowUtils";
import { ChevronDown, X } from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import useFlowStore from "../../flowStore";
import SelectVar from "./SelectVar";
import type { NodeParamWithValue, ValidateRegistrar, VarLabelMap, VarValidateRegistrar } from "./types";

type OutputItem = { key: string; label: string };
type VarSelectValue = string[];

type VarSelectParam = NodeParamWithValue<VarSelectValue> & {
  linkage: string;
  varZh?: VarLabelMap;
};

type VarSelectItemProps = {
  nodeId: string;
  data: VarSelectParam;
  onChange: (value: VarSelectValue) => void;
  onOutPutChange: (key: string, value: OutputItem[]) => void;
  onValidate: ValidateRegistrar;
  onVarEvent?: VarValidateRegistrar;
};

type VarOption = { value: string; label: string };
type VarNode = { id: string; name: string };

type VarCheckItem = {
  node: VarNode;
  variable: VarOption;
};

export const valueToOutput = (newValues: VarSelectValue, varZh: VarLabelMap) => {
  return newValues.map(el => {
    const labelName = varZh[el] ?? el;
    const labelParts = labelName.split('/');
    return {
      key: el.split('.')[1].replace('#', '_'),
      label: labelParts[1] ?? labelParts[0] ?? labelName
    };
  });
};

export default function VarSelectItem({ nodeId, data, onChange, onOutPutChange, onValidate, onVarEvent }: VarSelectItemProps) {
  const [value, setValue] = React.useState<VarSelectValue>(() => data.value || []);
  const [error, setError] = React.useState(false);

  const updateValue = (newValues: VarSelectValue) => {
    const outputVar = valueToOutput(newValues, data.varZh || {});
    onOutPutChange(data.linkage, outputVar);
    setValue(newValues);
    onChange(newValues);
  };

  const handleDelete = (val: string) => updateValue(value.filter(el => el !== val));
  const handleChange = (item: VarNode, v: VarOption) => {
    const itemVar = `${item.id}.${v.value}`;
    if (!value.includes(itemVar)) {
      if (!data.varZh) data.varZh = {}; // 确保 data.varZh 已初始化
      data.varZh[itemVar] = `${item.name}/${v.label}`;
      const newValues = [...value, itemVar];
      updateValue(newValues);
    }
  };

  const handleVarChange = useCallback((checked: boolean, items: VarCheckItem[]) => {
    const newValues = value.filter(el => !items.some(({ node, variable }) => `${node.id}.${variable.value}` === el));
    if (!checked) return updateValue(newValues);

    items.map(({ node, variable }) => {
      const itemVar = `${node.id}.${variable.value}`;
      if (!data.varZh) data.varZh = {};
      data.varZh[itemVar] = `${node.name}/${variable.label}`;
      newValues.push(itemVar);
    })
    updateValue(newValues);
  }, [value]);

  const { t } = useTranslation('flow')
  useEffect(() => {
    data.required && onValidate(() => {
      if (!data.value.length) {
        setError(true)
        return data.label + ' ' + t('required')
      }
      setError(false)
      return false
    })
    return () => onValidate(() => false)
  }, [data.value])


  // 校验变量是否可用
  const { flow } = useFlowStore();
  const [errorKeys, setErrorKeys] = useState<string[]>([])
  const validateVarAvailble = () => {
    const flowNodes = (flow?.nodes ?? []) as Parameters<typeof isVarInFlow>[1];
    let error = ''
    const _errorKeys: string[] = []
    value.map(key => {
      const _error = isVarInFlow(nodeId, flowNodes, key, data.varZh?.[key]);
      if (_error) {
        _errorKeys.push(key)
        error = _error
      }
    })
    setErrorKeys(_errorKeys)
    return Promise.resolve(error);
  };
  useEffect(() => {
    onVarEvent && onVarEvent(validateVarAvailble);
    return () => onVarEvent && onVarEvent(() => false);
  }, [data, value]);

  return <div className='node-item mb-4' data-key={data.key}>
    <div className="flex justify-between items-center">
      <Label className="flex items-center atai-label">
        {data.required && <span className="text-red-500">*</span>}
        {data.label}
        {data.help && <QuestionTooltip content={data.help} />}
      </Label>
      <Badge variant="outline" className="bg-[#E6ECF6] text-[#2B53A0]">{data.key}</Badge>
    </div>
    <SelectVar nodeId={nodeId} itemKey={data.key} multip value={value} onSelect={handleChange} onCheck={handleVarChange}>
      <div className={`${error && 'border-red-500'} no-drag nowheel mt-2 group flex min-h-8 w-full items-start justify-between rounded-sm border border-input bg-search-input px-3 py-1 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1 data-[placeholder]:text-gray-400`}>
        <div className="flex min-w-0 flex-1 w-full flex-wrap">
          {value.length ? value.map(item => <Badge
            onPointerDown={(e) => e.stopPropagation()}
            key={item}
            className={`flex max-w-full break-all whitespace-normal items-center gap-1 select-none bg-primary/20 text-primary hover:bg-primary/15 m-[2px] ${errorKeys.includes(item) && 'bg-red-100 border-red-600'}`}>
            {data.varZh?.[item]}
            <button
              type="button"
              className="inline-flex items-center justify-center"
              onPointerDownCapture={(e) => {
                e.preventDefault()
                e.stopPropagation()
              }}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                handleDelete(item)
              }}
            >
              <X className="h-3 w-3 min-w-3" />
            </button>
          </Badge>
          ) : <span className="text-gray-400 mt-0.5">{data.placeholder}</span>}
        </div>
        <ChevronDown className="h-5 w-5 min-w-5 opacity-80 group-data-[state=open]:rotate-180" />
      </div>
    </SelectVar>
  </div>
};


// 单选
type VarSelectSingleParam = NodeParamWithValue<string> & {
  varZh?: VarLabelMap;
};

type VarSelectSingleProps = {
  nodeId: string;
  data: VarSelectSingleParam;
  onChange: (value: string) => void;
  onValidate: ValidateRegistrar;
  onVarEvent?: VarValidateRegistrar;
};

export function VarSelectSingleItem({ nodeId, data, onChange, onValidate, onVarEvent }: VarSelectSingleProps) {
  const [value, setValue] = React.useState<string | undefined>(data.value)
  const { t } = useTranslation('flow')

  const handleChange = (item: VarNode, v: VarOption) => {
    // [nodeId.xxx]
    const itemKey = `${item.id}.${v.value}`
    const itemLabel = `${item.name}/${v.label}`
    if (value === itemKey) return
    // varZh  {nodeId.xxx: '中文'}
    if (data.varZh) {
      data.varZh[itemKey] = itemLabel
    } else {
      data.varZh = { [itemKey]: itemLabel }
    }
    setValue(itemKey)
    onChange(itemKey)
  }

  const [error, setError] = React.useState(false)
  useEffect(() => {
    data.required && onValidate(() => {
      if (!data.value) {
        setError(true)
        return data.label + t('required')
      }
      setError(false)
      return false
    })
    return () => onValidate(() => false)
  }, [data.value])

  // 校验变量是否可用
  const { flow } = useFlowStore();
  const validateVarAvailble = () => {
    const flowNodes = (flow?.nodes ?? []) as Parameters<typeof isVarInFlow>[1];
    if (!value) return Promise.resolve('');
    const error = isVarInFlow(nodeId, flowNodes, value, data.varZh?.[value])
    error && setError(true)
    return Promise.resolve(error);
  };
  useEffect(() => {
    onVarEvent && onVarEvent(validateVarAvailble);
    return () => onVarEvent && onVarEvent(() => false);
  }, [data, value]);

  return <div className='node-item mb-4' data-key={data.key}>
    <div className="flex justify-between items-center">
      <Label className="flex items-center atai-label">
        {data.required && <span className="text-red-500">*</span>}
        {data.label}
        {data.help && <QuestionTooltip content={data.help} />}
      </Label>
      {/* <Badge variant="outline" className="bg-[#E6ECF6] text-[#2B53A0]">{data.key}</Badge> */}
    </div>
    <SelectVar nodeId={nodeId} itemKey={data.key} onSelect={handleChange}>
      <div className={`${error && 'border-red-500'} no-drag nowheel mt-2 group flex h-8 w-full items-center justify-between whitespace-nowrap rounded-sm border border-input bg-search-input px-3 py-1 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1 data-[placeholder]:text-gray-400`}>
        <div className="flex flex-wrap">
          {value ? data.varZh?.[value] : <span className="text-gray-400">{data.placeholder}</span>}
        </div>
        <ChevronDown className="h-5 w-5 min-w-5 opacity-80 group-data-[state=open]:rotate-180" />
      </div>
    </SelectVar>
  </div>
};
