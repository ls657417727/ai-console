import { Label } from "@gce/ui";
import MultiSelect from "@/components/common/multi";
import { readFileLibDatabase, getKnowledgeDetailApi } from "@/features/space/resource/knowledge/api";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import useFlowStore from "../../flowStore";
import { useAuth } from "@/context/auth-provider";
import type { WorkflowNode } from "../../flow";
import type { NodeParamWithValue, ValidateRegistrar, VarValidateRegistrar } from "./types";

type KnowledgeItem = {
  id: number
  name: string
}

type KnowledgeListResponse = {
  data: KnowledgeItem[]
  total?: number
}

type KnowledgeQaValueItem = {
  key: string | number
  label: string
}

type KnowledgeQaParam = NodeParamWithValue<KnowledgeQaValueItem[]> & {
  placeholder?: string
  required?: boolean
  label?: string
}

type MultiSelectOption = {
  label: string
  value: string
}

type KnowledgeQaSelectItemProps = {
  nodeId: string
  data: KnowledgeQaParam
  onChange: (value: KnowledgeQaValueItem[]) => void
  onValidate: ValidateRegistrar
  onVarEvent?: VarValidateRegistrar
}

export default function KnowledgeQaSelectItem({ nodeId, data, onChange, onValidate, onVarEvent }: KnowledgeQaSelectItemProps) {
  const { t } = useTranslation('flow')
  const { flow } = useFlowStore()
  const { activeSpace } = useAuth()
  const [value, setValue] = useState<MultiSelectOption[]>(() => data.value.map(el => {
    return { label: el.label, value: String(el.key) }
  }))
  const [options, setOptions] = useState<MultiSelectOption[]>([]);
  const originOptionsRef = useRef<KnowledgeItem[]>([])

  const pageRef = useRef(1)
  const reload = (page: number, name: string) => {
    const spaceId = activeSpace?.id
    if (!spaceId) return
    readFileLibDatabase({ page, pageSize: 60, name, type: 1 }, spaceId)
      .then((res) => {
        pageRef.current = page
        const payload = (res ?? {}) as KnowledgeListResponse
        const list = Array.isArray(payload.data) ? payload.data : []
        originOptionsRef.current = list
        const opts = list.map(el => ({ label: el.name, value: String(el.id) }))
        setOptions(_ops => page > 1 ? [..._ops, ...opts] : opts)
      })
  }


  useEffect(() => {
    if (!activeSpace?.id) return
    reload(1, '')
  }, [activeSpace?.id])

  // 加载更多
  const loadMore = (name: string) => {
    reload(pageRef.current + 1, name)
  }

  const handleSelect = (resVals: MultiSelectOption[]) => {
    setValue(resVals)
    onChange(resVals.map(el => ({
      key: Number(el.value),
      label: el.label
    }))
    )
  }

  const [error, setError] = useState(false)
  useEffect(() => {
    data.required && onValidate(() => {
      if (!data.value.length) {
        setError(true)
        return data.label + ' ' + t('required')
      }
      if (data.value.some(item => /input_[a-zA-Z0-9]+\.file/.test(String(item.key)))) {
        return 'input_file'
      }
      setError(false)
      return false
    })

    return () => onValidate(() => false)
  }, [data.value])

  // 校验变量是否可用
  const [errorKeys, setErrorKeys] = useState<string[]>([])
  const validateVarAvailble = async () => {
    if (!value.length) return ''
    let error = '';
    const _errorKeys: string[] = [];
    const spaceId = activeSpace?.id
    if (!spaceId) return ''
    const ids = value.map(el => Number(el.value)).filter(id => !Number.isNaN(id))
    const effectiveKnowledges = await getKnowledgeDetailApi(ids, spaceId)
      .then(res => Array.isArray(res) ? res : [])
      .catch(() => [])
    for (const el of value) {
      const id = Number(el.value)
      if (!effectiveKnowledges.some(base => base.id === id)) {
        const flowNodes = (flow?.nodes ?? []) as unknown as Array<{ id: string; data: WorkflowNode }>;
        const nodeName = flowNodes.find(node => node.id === nodeId)?.data?.name ?? ''
        error = `${nodeName}节点错误：${el.label}不存在.`
        error && _errorKeys.push(el.value);
      }
      setErrorKeys(_errorKeys);
    }
    return error;
  };
  useEffect(() => {
    onVarEvent && onVarEvent(validateVarAvailble);
    return () => onVarEvent && onVarEvent(() => false);
  }, [data, value]);

  return <div className='node-item mb-4'>
    <Label className="flex items-center atai-label mb-2">
      {data.required && <span className="text-red-500">*</span>}
      {data.label}
    </Label>
    <MultiSelect
      id="knowledge-qaselect"
      error={error}
      errorKeys={errorKeys}
      multiple
      className={''}
      value={value}
      options={options}
      placeholder={data.placeholder}
      searchPlaceholder={t('build.searchBaseName')}
      onChange={handleSelect}
      onLoad={() => reload(1, '')}
      onSearch={(val) => reload(1, val)}
      onScrollLoad={(val) => loadMore(val)}
    >
      {/* {children?.(reload)} */}
    </MultiSelect>
  </div>
};
