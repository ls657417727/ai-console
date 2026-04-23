import MultiSelect from "@/components/common/multi";
import { Tabs, TabsList, TabsTrigger } from "@gce/ui";
import { useAuth } from "@/context/auth-provider";
// import { knowledgeKnowledgeGetKnowledgeGet } from "@/servers";
import type { RequestResult } from "@/servers/request/request";
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

type TabsHeadProps = {
  onChange: (value: string) => void
}

const TabsHead = memo(({ onChange }: TabsHeadProps) => {
  const { t } = useTranslation('flow')

  return <Tabs defaultValue="file" className="mb-2" onValueChange={onChange}>
    <TabsList className="grid w-full grid-cols-2 py-1 max-w-80">
      <TabsTrigger value="file" className="text-xs">{t('lib.fileData')}</TabsTrigger>
      <TabsTrigger value="qa" className="text-xs">{t('lib.qaData')}</TabsTrigger>
    </TabsList>
  </Tabs>
})

const enum KnowledgeType {
  FILE = 'file',
  QA = 'qa',
  ALL = 'all'
}
type KnowledgeTypeValues = `${KnowledgeType}`;

type KnowledgeItem = {
  id: number
  name: string
}

type KnowledgeListResponse = {
  data: KnowledgeItem[]
  total?: number
}

type SelectOption = {
  label: string
  value: string
}

type KnowledgeSelectProps = {
  type?: KnowledgeTypeValues
  multiple?: boolean
  className?: string
  value?: SelectOption[] | string[] | null
  disabled?: boolean
  onChange: (value: SelectOption[] | string[] | null) => void
  children?: (reload: (page: number, name: string) => void) => ReactNode
}

const guardRequest = async <T,>(promise: Promise<RequestResult<T>>) => {
  const result = await promise
  if (result.error) throw result.error
  return result.data
}

export default function KnowledgeSelect({
  type = KnowledgeType.ALL,
  multiple = false,
  className = '',
  value,
  disabled = false,
  onChange,
  children
}: KnowledgeSelectProps) {

  const { t } = useTranslation('flow')
  const { activeSpace } = useAuth()
  const [options, setOptions] = useState<SelectOption[]>([]);
  const originOptionsRef = useRef<KnowledgeItem[]>([])

  const pageRef = useRef(1)
  const typeRef = useRef(type === 'qa' ? 1 : 0)
  const reload = (page: number, name: string) => {
    const spaceId = activeSpace?.id
    if (!spaceId) return
    // guardRequest(knowledgeKnowledgeGetKnowledgeGet({
    //     page_num: page,
    //     page_size: 60,
    //     name,
    //     type: typeRef.current,
    //     space_id: spaceId
    // })).then((res) => {
    //     pageRef.current = page
    //     const payload = (res ?? {}) as KnowledgeListResponse
    //     const list = Array.isArray(payload.data) ? payload.data : []
    //     originOptionsRef.current = list
    //     const opts = list.map(el => ({ label: el.name, value: String(el.id) }))
    //     setOptions(_ops => page > 1 ? [..._ops, ...opts] : opts)
    // }).catch(() => {})
  }

  useEffect(() => {
    if (!activeSpace?.id) return
    reload(1, '')
  }, [activeSpace?.id])

  // const handleChange = (res) => {
  //     // id => obj
  //     onChange(res.map(el => originOptionsRef.current.find(el2 => el2.id === el)))
  // }

  // 加载更多
  const loadMore = (name: string) => {
    reload(pageRef.current + 1, name)
  }

  const handleTabChange = (val: string) => {
    typeRef.current = val === 'qa' ? 1 : 0
    reload(1, '')
    const inputDom = document.getElementById('knowledge-select') as HTMLInputElement | null
    if (inputDom) {
      inputDom.value = ''
    }
  }

  const normalizedValue: SelectOption[] = Array.isArray(value)
    ? value.map((item) => {
      if (typeof item === 'string') {
        const option = options.find(op => op.value === item)
        return option ?? { label: item, value: item }
      }
      return item
    })
    : []

  return <MultiSelect
    id="knowledge-select"
    tabs={type === KnowledgeType.ALL ? <TabsHead onChange={handleTabChange} /> : null}
    multiple={multiple}
    className={className}
    value={normalizedValue}
    disabled={disabled}
    options={options}
    placeholder={t('build.selectKnowledgeBase')}
    searchPlaceholder={t('build.searchBaseName')}
    onChange={onChange}
    onLoad={() => {
      typeRef.current = type === 'qa' ? 1 : 0
      reload(1, '');
    }}
    onSearch={(val: string) => reload(1, val)}
    onScrollLoad={(val: string) => loadMore(val)}
  >
    {children?.(reload)}
  </MultiSelect>
};
