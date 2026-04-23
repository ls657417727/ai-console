import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Card } from '@gce/ui'
import { TableLayout } from '@/components/table/table-layout'
import BreadcrumbComp from '@/components/breadcrumb'
import EmptyComp from '@/components/common/empty-comp'
import { getImageUrlById } from '@/lib/utils'
import { llmGetModelDetailGet, modelVendorListGet } from '@/servers/api/atai-agent-platform/v1/v1'
import { useEffect, useState } from 'react'
import { useDict } from '@/hooks/use-dict'

export default function ModelDetailPage() {
  const { t } = useTranslation('space')
  const { id } = useParams({ from: '/_authenticated/space/model/detail/$id' })
  const modelId = Number(id)
  const hasValidId = Number.isFinite(modelId)
  const { dataMap: modelTypeMap } = useDict('model_type')

  const { data: detailRes, isFetching } = useQuery({
    queryKey: ['modelDetail', modelId],
    queryFn: () => llmGetModelDetailGet({ model_id: modelId }),
    enabled: hasValidId,
    gcTime: 0,
  })

  const detail = detailRes?.data
  const emptyText = t('common.empty', '-')
  const name = detail?.modelName ?? emptyText

  // 获取厂商图标
  const [vendorIconUrl, setVendorIconUrl] = useState('')
  const [vendorOptions, setVendorOptions] = useState<Array<{ value: number; label: string; icon?: string }>>([])

  useEffect(() => {
    const loadVendors = async () => {
      const { data } = await modelVendorListGet({ status: 1 })
      if (data) {
        setVendorOptions(data.map((vendor) => ({
          value: vendor.id,
          label: vendor.name,
          icon: vendor.icon,
        })))
      }
    }
    loadVendors()
  }, [])

  useEffect(() => {
    const loadVendorIcon = async () => {
      if (!detail?.vendorName) {
        setVendorIconUrl('')
        return
      }
      // 根据 vendorName 查找对应的厂商图标
      const vendor = vendorOptions.find((v) => v.label === detail.vendorName)
      if (vendor?.icon) {
        const url = await getImageUrlById(vendor.icon)
        setVendorIconUrl(url)
      } else {
        setVendorIconUrl('')
      }
    }
    loadVendorIcon()
  }, [detail?.vendorName, vendorOptions])
  const modelTypes = Array.isArray(detail?.modelType) ? detail?.modelType ?? [] : detail?.modelType ? [detail.modelType] : []
  const modelTypeLabel = modelTypes.length
    ? modelTypes.map((type) => modelTypeMap[type]?.label || type).join(' / ')
    : emptyText
  const description = detail?.description ?? emptyText
  const sourceLabel = detail?.source === 1
    ? t('model.official')
    : detail?.source === 2
      ? t('model.personal')
      : emptyText
  const company = detail?.vendorName ?? detail?.serverName ?? sourceLabel ?? emptyText
  const updatedAt = detail?.updateTime ?? emptyText
  const contextLength = detail?.maxLength ?? emptyText
  const avatarText = name === emptyText ? emptyText : name.slice(0, 1)

  const breadcrumbList = [
    { name: t('model.title'), to: '/space/model' },
    { name: t('model.detail'), to: '' },
  ]

  const newLocal = "text-lg font-semibold text-primary"
  return (
    <TableLayout title={<BreadcrumbComp list={breadcrumbList} />} loading={isFetching}>
      {!detail && !isFetching ? (
        <EmptyComp
          title={t('common.noData')}
          description={t('common.tryLater')}
          loading={isFetching}
        />
      ) : (
        <Card className="flex-1 p-8 space-y-8 border-none shadow-none bg-background">
          <div className="flex gap-6 items-start">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-border/10 flex items-center justify-center shrink-0 overflow-hidden">
              {vendorIconUrl ? (
                <img
                  src={vendorIconUrl}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className={newLocal}>{avatarText}</span>
              )}
            </div>

            <div className="space-y-4 flex-1">
              <div className="flex flex-col gap-2">
                <h2 className="text-xl font-semibold text-foreground">{name}</h2>
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed max-w-4xl">
                {description}
              </p>

              <div className="grid grid-cols-4 gap-4 pt-4">
                <div className="bg-muted rounded-sm p-4 space-y-2">
                  <div className="text-xs text-muted-foreground">{t('company')}</div>
                  <div className="flex items-center gap-2">
                    {vendorIconUrl && (
                      <img
                        src={vendorIconUrl}
                        alt=""
                        className="h-5 w-5 rounded-[3px] border border-border bg-muted object-cover"
                      />
                    )}
                    <div className="text-sm font-normal text-foreground">{company}</div>
                  </div>
                </div>

                <div className="bg-muted rounded-sm p-4 space-y-2">
                  <div className="text-xs text-muted-foreground">{t('model.type')}</div>
                  <div className="text-sm font-normal text-foreground">{modelTypeLabel}</div>
                </div>

                <div className="bg-muted rounded-sm p-4 space-y-2">
                  <div className="text-xs text-muted-foreground">{t('updated_at')}</div>
                  <div className="text-sm font-normal text-foreground">{updatedAt}</div>
                </div>

                <div className="bg-muted rounded-sm p-4 space-y-2">
                  <div className="text-xs text-muted-foreground">{t('context_length')}</div>
                  <div className="text-base font-medium text-foreground">{contextLength}</div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}
    </TableLayout>
  )
}
