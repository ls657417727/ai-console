import { Label, Tabs, TabsList, TabsTrigger, QuestionTooltip } from "@gce/ui";
import MultiSelect from "@/components/common/multi";
import { readFileLibDatabase, getKnowledgeDetailApi } from "@/features/space/resource/knowledge/api";
import { isVarInFlow } from "@/lib/flowUtils";
import { memo, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import useFlowStore from "../../flowStore";
import { useAuth } from "@/context/auth-provider";
import type { NodeParamWithValue, ValidateConfig, ValidateRegistrar, VarValidateRegistrar } from "./types";


type TabsHeadProps = {
  tab: KnowledgeTypeValues;
  onChange: (value: KnowledgeTypeValues) => void;
};

const TabsHead = memo(({ tab, onChange }: TabsHeadProps) => {
  const { t } = useTranslation('flow');

  return (
    <Tabs defaultValue={tab} className="mb-2" onValueChange={(val) => onChange(val as KnowledgeTypeValues)}>
      <TabsList className="grid w-full grid-cols-2 py-1 max-w-80">
        <TabsTrigger value="knowledge" className="text-xs">
          {t('documentKnowledgeBase')}
        </TabsTrigger>
        <TabsTrigger value="tmp" className="text-xs">
          {t('temporarySessionFiles')}
          <QuestionTooltip content={t('storeFilesSentInCurrentSession')} />
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
});


const enum KnowledgeType {
  Knowledge = 'knowledge',
  Temp = 'tmp'
}
type KnowledgeTypeValues = `${KnowledgeType}`;

type KnowledgeItem = {
  id: number;
  name: string;
}

type KnowledgeListResponse = {
  data: KnowledgeItem[];
  total?: number;
}

type KnowledgeValueItem = {
  key: string | number;
  label: string;
};

type KnowledgeValue = {
  type: KnowledgeTypeValues;
  value: KnowledgeValueItem[];
};

type KnowledgeSelectParam = NodeParamWithValue<KnowledgeValue> & {
  placeholder?: string;
  required?: boolean;
  label?: string;
};

type MultiSelectOption = {
  label: string;
  value: string;
};

type FormInputValue = {
  type?: string;
  key?: string;
  value?: string;
};

type KnowledgeSelectItemProps = {
  data: KnowledgeSelectParam;
  nodeId: string;
  onChange: (value: KnowledgeValue) => void;
  onVarEvent?: VarValidateRegistrar;
  onValidate: ValidateRegistrar;
};

export default function KnowledgeSelectItem({ data, nodeId, onChange, onVarEvent, onValidate }: KnowledgeSelectItemProps) {
  const { flow } = useFlowStore()
  const { activeSpace } = useAuth()

  const currentTabRef = useRef<KnowledgeTypeValues>(data.value.type)
  const [tabType, setTabType] = useState<KnowledgeTypeValues>(data.value.type)
  const [value, setValue] = useState<MultiSelectOption[]>(() => data.value.value.map(el => {
    return { label: el.label, value: String(el.key) }
  }))

  const { t } = useTranslation('flow')
  const [options, setOptions] = useState<MultiSelectOption[]>([]);
  const [fileOptions, setFileOptions] = useState<MultiSelectOption[]>([])
  const originOptionsRef = useRef<KnowledgeItem[]>([])

  const pageRef = useRef(1)
  const reload = (page: number, name: string) => {
    const spaceId = activeSpace?.id
    if (!spaceId) return
    readFileLibDatabase({ page, pageSize: 60, name, type: 0 }, spaceId)
      .then((res) => {
        pageRef.current = page
        const payload = (res ?? {}) as KnowledgeListResponse
        const list = Array.isArray(payload.data) ? payload.data : []
        originOptionsRef.current = list
        const opts = list.map(el => ({ label: el.name, value: String(el.id) }))
        setOptions(_ops => page > 1 ? [..._ops, ...opts] : opts)
      })
  }
  // input文件变量s
  const loadFiles = () => {
    const files: MultiSelectOption[] = []
    const flowNodes = (flow?.nodes ?? []) as Parameters<typeof isVarInFlow>[1];
    flowNodes.forEach(node => {
      if (node.data.type !== 'input') return
      if (node.data.tab?.value === "dialog_input") return
      node.data.group_params.forEach(group => {
        group.params.forEach(param => {
          if (param.key === 'form_input') {
            const formValues = Array.isArray(param.value) ? (param.value as FormInputValue[]) : [];
            formValues.forEach(val => {
              if (val.type !== 'file') return;
              const label = `${val.key ?? ''}(${val.value ?? ''})`;
              const key = val.key ?? '';
              if (!key) return;
              files.push({
                label,
                value: `${node.id}.${key}`
              })
            })
          }
        })
      })
    })
    setFileOptions(files)
  }

  useEffect(() => {
    if (!activeSpace?.id) return
    reload(1, '')
    loadFiles()
  }, [activeSpace?.id])

  // const handleChange = (res) => {
  //     // id => obj
  //     onChange(res.map(el => originOptionsRef.current.find(el2 => el2.id === el)))
  // }

  // 加载更多
  const loadMore = (name: string) => {
    reload(pageRef.current + 1, name)
  }

  const handleTabChange = (val: KnowledgeTypeValues) => {
    KnowledgeType.Knowledge === val ? reload(1, '') : loadFiles()

    setTabType(val)
    const inputDom = document.getElementById('knowledge-select-item') as HTMLInputElement | null
    if (inputDom) {
      inputDom.value = ''
    }
  }

  const handleSelect = (vals: MultiSelectOption[]) => {
    const resVals = currentTabRef.current === tabType ? vals : [vals[vals.length - 1]]
    setValue(resVals)
    onChange({
      type: tabType,
      value: resVals.map(el => ({ // 夸类型先清空value
        key: tabType === KnowledgeType.Knowledge ? Number(el.value) : el.value,
        label: el.label
      }))
    })

    currentTabRef.current = tabType
  }

  const [error, setError] = useState(false)
  useEffect(() => {
    // data.required && onValidate(() => {
    onValidate((config) => {
      if (data.required && !data.value.value.length) {
        setError(true)
        return data.label + ' ' + t('required')
      }
      if (data.value.value.some(item => /input_[a-zA-Z0-9]+\.file/.test(String(item.key)))) {
        return 'input_file'
      }

      setError(false)
      return false
    })

    return () => onValidate(() => false)
  }, [data.value])

  // 校验变量是否可用
  const [errorKeys, setErrorKeys] = useState<string[]>([])
  const validateVarAvailable = async (config?: ValidateConfig) => {
    if (!value.length) return ''
    let error = '';
    // 单节点运行校验临时文件
    if (config?.tmp && data.value.value.length && data.value.type === 'tmp') {
      setError(true)
      return t('temporaryKbNoSingleDebug')
    }
    const _errorKeys: string[] = [];
    if (data.value.type === KnowledgeType.Knowledge) {
      const spaceId = activeSpace?.id
      if (!spaceId) return ''
      const ids = value.map(el => Number(el.value)).filter(id => !Number.isNaN(id))
      const effectiveKnowledges = await getKnowledgeDetailApi(ids, spaceId)
        .then(res => Array.isArray(res) ? res : [])
        .catch(() => [])
      for (const el of value) {
        const elId = Number(el.value)
        if (!effectiveKnowledges.some(base => base.id === elId)) {
          const nodeName = flow?.nodes.find(node => node.id === nodeId)?.data?.name ?? ''
          error = `${nodeName}节点错误：${el.label}不存在.`
          error && _errorKeys.push(el.value);
        }
      }
      setErrorKeys(_errorKeys);
      return error;
    }
    const flowNodes = (flow?.nodes ?? []) as Parameters<typeof isVarInFlow>[1];
    for (const el of value) {
      // Check if variable exists in flow
      const _error = isVarInFlow(nodeId, flowNodes, el.value, '');
      if (_error) {
        _errorKeys.push(el.value);
        error = _error;
      }
    }
    setErrorKeys(_errorKeys);
    return error;
  };

  useEffect(() => {
    onVarEvent && onVarEvent(validateVarAvailable);
    return () => onVarEvent && onVarEvent(() => false);
  }, [data, value]);

  return <div className='node-item mb-4'>
    <Label className="flex items-center atai-label mb-2">
      {data.required && <span className="text-red-500">*</span>}
      {data.label}
    </Label>
    <MultiSelect
      id="knowledge-select-item"
      error={error}
      errorKeys={errorKeys}
      tabs={<TabsHead tab={tabType} onChange={handleTabChange} />}
      multiple
      className={''}
      hideSearch={tabType === KnowledgeType.Temp}
      value={value}
      options={tabType === KnowledgeType.Knowledge ? options : fileOptions}
      placeholder={data.placeholder || ''}
      searchPlaceholder={t('build.searchBaseName')}
      onChange={handleSelect}
      onLoad={() => { reload(1, ''); loadFiles() }}
      onSearch={(val) => reload(1, val)}
      onScrollLoad={(val) => loadMore(val)}
    >
      {/* {children?.(reload)} */}
    </MultiSelect>
  </div>
};
