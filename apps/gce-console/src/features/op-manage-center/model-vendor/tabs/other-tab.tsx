import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, Loader2 } from 'lucide-react'
import {
  type ConfigItem,
  type OtherSceneLLMConfig,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  configGetOtherSceneLlmGet,
  configUpdateOtherSceneLlmPost,
} from '@/servers/api/atai-agent-platform/v1/v1'
import { Button, Label } from '@gce/ui'
import { useToast } from '@/hooks/use-toast'
import Card from '@/components/common/card'
import { ModelSelect } from '@/components/common/model-select'
import { cn } from '@/lib/utils'

// 场景配置项类型
type SceneConfigItem = {
  key: string
  title: string
  required?: boolean
}

// 三个场景配置项定义 - title 使用 i18n key
const SCENE_CONFIG_ITEMS: SceneConfigItem[] = [
  {
    key: 'evaluation_llm',
    title: 'evaluationModelTitle',
    required: true,
  },
  {
    key: 'workflow_llm',
    title: 'workflowModelTitle',
    required: true,
  },
  {
    key: 'prompt_llm',
    title: 'promptModelTitle',
    required: true,
  },
]

// 单个模型选择卡片组件
interface SceneModelCardProps {
  item: SceneConfigItem
  config: OtherSceneLLMConfig | undefined
  onModelChange: (key: string, modelId: number, modelName: string) => void
}

function SceneModelCard({
  item,
  config,
  onModelChange,
  saving,
  loading,
  t,
}: SceneModelCardProps & { saving: boolean; loading: boolean; t: (key: string) => string }) {
  const [open, setOpen] = useState(false)

  const selectedModelId = config?.modelId ? String(config.modelId) : ''
  const selectedModelName = config?.modelName || ''

  return (
    <Card
      title={
        item.required ? (
          <>
            <span className="mr-1 text-red-500">*</span>
            {t(`page.opManageCenter.modelVendor.other.${item.title}`)}
          </>
        ) : (
          t(`page.opManageCenter.modelVendor.other.${item.title}`)
        )
      }
    >
      <div className="space-y-2">
        <Label>{t('page.opManageCenter.modelVendor.other.model')}</Label>
        <Button
          variant="outline"
          role="combobox"
          type="button"
          className={cn(
            'w-full justify-between font-normal',
            !selectedModelName && 'text-muted-foreground'
          )}
          onClick={() => !saving && !loading && setOpen(true)}
          disabled={saving || loading}
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {t('page.opManageCenter.modelVendor.other.loading')}
            </>
          ) : (
            <>
              {selectedModelName || t('page.opManageCenter.modelVendor.other.pleaseSelectModel')}
              <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </>
          )}
        </Button>
      </div>
      <ModelSelect
        open={open}
        onOpenChange={setOpen}
        mode="single"
        required={item.required}
        value={selectedModelId ? [selectedModelId] : []}
        onChange={(ids, models) => {
          if (ids.length > 0) {
            onModelChange(item.key, Number(ids[0]), models[0]?.name || '')
          } else {
            // 处理清空的情况
            onModelChange(item.key, 0, '')
          }
        }}
      />
    </Card>
  )
}

export function OtherTab() {
  const { t } = useTranslation()
  const { message } = useToast()

  const [configList, setConfigList] = useState<ConfigItem[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // 保存临时选择的模型信息（用于立即显示）
  const tempModelRef = useRef<Record<string, { id: number; name: string }>>({})

  // 加载配置
  const loadConfig = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await configGetOtherSceneLlmGet()
      if (!error && data) {
        setConfigList(data)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  // 初始化加载
  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  // 根据key获取配置
  const getConfigByKey = useCallback(
    (key: string): OtherSceneLLMConfig | undefined => {
      const item = configList.find((item) => item.key === key)
      // 如果有临时选择的模型，优先返回临时数据
      const tempModel = tempModelRef.current[key]
      if (tempModel) {
        return {
          modelId: tempModel.id,
          modelName: tempModel.name,
        }
      }
      return item?.config
    },
    [configList]
  )

  // 处理模型选择变化
  const handleModelChange = useCallback(
    (key: string, modelId: number, modelName: string) => {
      // 更新临时数据（用于立即显示）
      if (modelId) {
        tempModelRef.current[key] = { id: modelId, name: modelName }
      } else {
        delete tempModelRef.current[key]
      }
      // 更新配置列表状态以立即反映变化
      setConfigList((prev) =>
        prev.map((item) =>
          item.key === key
            ? {
                ...item,
                config: modelId
                  ? { modelId, modelName }
                  : undefined,
              }
            : item
        )
      )
    },
    []
  )

  // 保存配置
  const handleSave = useCallback(async () => {
    setSaving(true)
    try {
      // 构建更新请求
      const updateData: { key: string; config?: OtherSceneLLMConfig }[] =
        SCENE_CONFIG_ITEMS.map((item) => {
          const tempModel = tempModelRef.current[item.key]
          if (tempModel) {
            return {
              key: item.key,
              config: {
                modelId: tempModel.id,
                modelName: tempModel.name,
              },
            }
          } else {
            // 未修改的项，保持原配置
            const existingConfig = configList.find(
              (c) => c.key === item.key
            )?.config
            return {
              key: item.key,
              config: existingConfig,
            }
          }
        })

      const { error } = await configUpdateOtherSceneLlmPost(updateData)
      if (error) {
        message({ description: t('page.opManageCenter.modelVendor.other.saveFailed'), variant: 'error' })
        return
      }

      message({ description: t('page.opManageCenter.modelVendor.other.saveSuccess'), variant: 'success' })

      // 清空临时数据并重新加载配置
      tempModelRef.current = {}
      await loadConfig()
    } finally {
      setSaving(false)
    }
  }, [message, configList, loadConfig])

  return (
    <div className="flex h-full flex-col gap-6 overflow-auto p-6">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(350px,1fr))] gap-4">
        {SCENE_CONFIG_ITEMS.map((item) => (
          <SceneModelCard
            key={item.key}
            item={item}
            config={getConfigByKey(item.key)}
            onModelChange={handleModelChange}
            saving={saving}
            loading={loading}
            t={t}
          />
        ))}
      </div>

      {/* 保存按钮 */}
      <div className="flex justify-end pt-4">
        <Button
          type="button"
          onClick={handleSave}
          disabled={saving || loading}
        >
          {saving ? t('page.opManageCenter.modelVendor.other.saving') : t('page.opManageCenter.modelVendor.other.saveConfig')}
        </Button>
      </div>
    </div>
  )
}
