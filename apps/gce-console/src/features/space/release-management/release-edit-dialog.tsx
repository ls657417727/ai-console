import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useState,
} from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  releaseByResourceTypeUpdatePlatformPost,
  releaseByResourceTypeVersionDetailByResourceIdGet,
  type ReleaseManageItem,
} from '@/servers'
import type {
  BodyCreateOrUpdateVersionReleaseApiV1ReleaseResourceTypeUpdatePlatformPost,
  VersionReleaseAccessCtrlCreateParam,
  VersionReleaseCreateParamReleasePlatform,
  VersionReleaseDetailWithAccessCtrl,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Label,
  Textarea,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { formatDate } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import DialogComp from '@/components/common/dialog'

type ReleaseEditFormValues = {
  releasePlatform: string
}

export type ReleaseEditDialogRef = {
  open: (record: ReleaseManageItem) => void
}

type ReleaseEditDialogProps = {
  spaceId: number
  onSuccess?: () => void
}

const RELEASE_TYPE_LABEL_MAP: Record<string, string> = {
  assistant: 'releaseManagement.releaseTypes.assistant',
  work_flow: 'releaseManagement.releaseTypes.workFlow',
  skill: 'releaseManagement.releaseTypes.skill',
  tool: 'releaseManagement.releaseTypes.tool',
}

const PLATFORM_LABEL_MAP: Record<string, string> = {
  AI_gateway: 'releaseManagement.platforms.aiGateway',
  WeCom: 'releaseManagement.platforms.weCom',
  WeChatServiceAccount: 'releaseManagement.platforms.weChatServiceAccount',
  WeChatSubscription: 'releaseManagement.platforms.weChatSubscription',
}

const APPROVAL_STATUS_LABEL_KEY_MAP: Record<number, string> = {
  0: 'releaseManagement.approvalStatuses.pending',
  1: 'releaseManagement.approvalStatuses.checking',
  2: 'releaseManagement.approvalStatuses.approved',
  3: 'releaseManagement.approvalStatuses.inReview',
  4: 'releaseManagement.approvalStatuses.rejected',
  6: 'releaseManagement.approvalStatuses.offline',
  7: 'releaseManagement.approvalStatuses.cancelled',
}

const formatTokenUsage = (value?: number) => {
  if (value === undefined || value === null) return '-'
  if (value < 1000) return String(value)
  const kValue = value / 1000
  const fixed = kValue < 10 ? kValue.toFixed(1) : kValue.toFixed(0)
  return `${fixed.replace(/\.0$/, '')}K`
}

const formSchema = z.object({
  releasePlatform: z
    .string()
    .trim()
    .min(1, '请输入发布平台配置')
    .refine(
      (value) => {
        try {
          const parsed = JSON.parse(value)
          return (
            Boolean(parsed) &&
            typeof parsed === 'object' &&
            !Array.isArray(parsed)
          )
        } catch {
          return false
        }
      },
      { message: '发布平台配置必须是合法的 JSON 对象' }
    ),
})

const resolveResourceType = (releaseType?: string) => {
  switch (releaseType) {
    case 'assistant':
      return 'assistant'
    case 'work_flow':
      return 'work_flow'
    case 'skill':
      return 'skill'
    case 'tool':
      return 'tool'
    default:
      return undefined
  }
}

const ReleaseEditDialog = forwardRef<
  ReleaseEditDialogRef,
  ReleaseEditDialogProps
>(({ spaceId, onSuccess }, ref) => {
  const { t } = useTranslation()
  const { t: tSpace } = useTranslation('space')
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [current, setCurrent] = useState<ReleaseManageItem | null>(null)
  const [detail, setDetail] =
    useState<VersionReleaseDetailWithAccessCtrl | null>(null)

  const form = useForm<ReleaseEditFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      releasePlatform: '{}',
    },
  })

  const loadReleasePlatform = useCallback(
    async (record: ReleaseManageItem) => {
      const resourceType = resolveResourceType(record.releaseType)
      if (!resourceType) {
        toast.error('无法识别发布类型')
        return
      }
      if (!spaceId || !record.resourceId) {
        toast.error('缺少必要的参数')
        return
      }

      setLoading(true)
      const { data, error } =
        await releaseByResourceTypeVersionDetailByResourceIdGet(
          resourceType,
          record.resourceId,
          { space_id: spaceId }
        )
      setLoading(false)
      if (error) return

      if (!data) {
        toast.error('获取版本详情失败')
        return
      }

      setDetail(data)

      const releasePlatform = data.releasePlatform ?? {}
      form.reset({
        releasePlatform: JSON.stringify(releasePlatform, null, 2),
      })
    },
    [form, spaceId, toast]
  )

  useImperativeHandle(
    ref,
    () => ({
      open(record) {
        setCurrent(record)
        setDetail(null)
        setOpen(true)
        form.reset({ releasePlatform: '{}' })
        void loadReleasePlatform(record)
      },
    }),
    [form, loadReleasePlatform]
  )

  const infoItems = useMemo(() => {
    const fallbackReleaseId = (current as any)?.release_id
    const fallbackResourceId = (current as any)?.resource_id
    const fallbackVersionName = (current as any)?.version_name

    const releaseTypeLabelKey = current?.releaseType
      ? RELEASE_TYPE_LABEL_MAP[String(current.releaseType)]
      : undefined
    const releaseTypeLabel = releaseTypeLabelKey
      ? tSpace(releaseTypeLabelKey)
      : current?.releaseType || '-'

    const approvalStatusLabelKey =
      current?.approvalStatus === undefined
        ? undefined
        : APPROVAL_STATUS_LABEL_KEY_MAP[Number(current.approvalStatus)]
    const approvalStatusLabel = approvalStatusLabelKey
      ? tSpace(approvalStatusLabelKey)
      : current?.approvalStatusName || '-'

    const platformLabels = (current?.platformTags ?? [])
      .map((tag) => {
        const key = PLATFORM_LABEL_MAP[String(tag)]
        return key ? tSpace(key) : String(tag)
      })
      .filter(Boolean)
    const platformValue = platformLabels.length
      ? platformLabels.join('、')
      : '-'

    const latestPublishedAt = current?.updatedTime
      ? formatDate(current.updatedTime, 'YYYY/M/D HH:mm')
      : '-'
    const tokenUsage = formatTokenUsage(current?.tokenUsage)

    return [
      {
        label: tSpace('releaseManagement.dialog.releaseId', {
          defaultValue: '发布ID',
        }),
        value:
          detail?.releaseId ?? current?.releaseId ?? fallbackReleaseId ?? '-',
      },
      {
        label: tSpace('releaseManagement.dialog.resourceId', {
          defaultValue: '资源ID',
        }),
        value:
          detail?.resourceId ??
          current?.resourceId ??
          fallbackResourceId ??
          '-',
      },
      {
        label: tSpace('releaseManagement.columns.resourceName', {
          defaultValue: '资源名称',
        }),
        value: current?.resourceName ?? '-',
      },
      {
        label: tSpace('releaseManagement.columns.creator', {
          defaultValue: '创建人',
        }),
        value: current?.creatorId ?? '-',
      },
      {
        label: tSpace('releaseManagement.dialog.versionName', {
          defaultValue: '版本名称',
        }),
        value:
          detail?.versionName ??
          current?.versionName ??
          fallbackVersionName ??
          '-',
      },
      {
        label: tSpace('releaseManagement.columns.releaseType', {
          defaultValue: '发布类型',
        }),
        value: releaseTypeLabel,
      },
      {
        label: tSpace('releaseManagement.columns.space', {
          defaultValue: '所属空间',
        }),
        value: current?.spaceName ?? '-',
      },
      {
        label: tSpace('releaseManagement.columns.approvalStatus', {
          defaultValue: '审批状态',
        }),
        value: approvalStatusLabel,
      },
      {
        label: tSpace('releaseManagement.columns.platforms', {
          defaultValue: '发布平台',
        }),
        value: platformValue,
      },
      {
        label: tSpace('releaseManagement.columns.latestPublishedAt', {
          defaultValue: '最近发布时间',
        }),
        value: latestPublishedAt,
      },
      {
        label: tSpace('releaseManagement.columns.tokenUsage', {
          defaultValue: 'Token消耗',
        }),
        value: tokenUsage,
      },
    ]
  }, [current, detail, tSpace])

  const parseReleasePlatform = (
    value: string
  ): VersionReleaseCreateParamReleasePlatform => {
    const trimmed = value.trim()
    const parsed = trimmed ? JSON.parse(trimmed) : {}
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('发布平台配置必须是合法的 JSON 对象')
    }
    return parsed as VersionReleaseCreateParamReleasePlatform
  }

  const handleSubmit = form.handleSubmit(async (values) => {
    if (!current) return
    if (!detail) {
      toast.error('缺少版本详情数据')
      return
    }
    const resourceType = resolveResourceType(current.releaseType)
    if (!resourceType) {
      toast.error('无法识别发布类型')
      return
    }
    if (!spaceId || !current.resourceId) {
      toast.error('缺少必要的参数')
      return
    }

    let releasePlatform: VersionReleaseCreateParamReleasePlatform
    try {
      releasePlatform = parseReleasePlatform(values.releasePlatform)
    } catch (error) {
      form.setError('releasePlatform', {
        message:
          error instanceof Error ? error.message : '发布平台配置解析失败',
      })
      return
    }

    const accessControlList: VersionReleaseAccessCtrlCreateParam[] = (
      detail.accessControlList ?? []
    ).map((item) => ({
      memberType: item.memberType,
      memberId: item.memberId,
    }))

    const requestBody: BodyCreateOrUpdateVersionReleaseApiV1ReleaseResourceTypeUpdatePlatformPost =
      {
        params: {
          versionName: detail.versionName,
          releaseTime: detail.releaseTime,
          description: detail.description,
          releasePlatform,
          privacy: detail.privacy,
          accessControlList,
        },
        space_id: spaceId,
        resource_id: detail.resourceId,
      }

    setLoading(true)
    const { error } = await releaseByResourceTypeUpdatePlatformPost(
      resourceType,
      requestBody
    )
    setLoading(false)
    if (error) return

    toast.success(t('common.editSuccess'))
    setOpen(false)
    onSuccess?.()
  })

  return (
    <DialogComp
      className='max-h-[80vh] w-[720px]'
      title={tSpace('releaseManagement.editDialog.title', {
        defaultValue: '编辑发布配置',
      })}
      open={open}
      setOpen={setOpen}
      loading={loading}
      onSubmit={handleSubmit}
    >
      <div className='space-y-6'>
        <div className='grid grid-cols-2 gap-4'>
          {infoItems.map((item) => (
            <div key={item.label} className='space-y-2'>
              <Label className='text-text-regular'>{item.label}</Label>
              <Input value={String(item.value ?? '-')} disabled />
            </div>
          ))}
        </div>

        <Form {...form}>
          <FormField
            control={form.control}
            name='releasePlatform'
            render={({ field }) => (
              <FormItem>
                <FormLabel className='text-text-regular'>
                  发布平台配置（JSON）
                </FormLabel>
                <FormControl>
                  <Textarea
                    placeholder='{}'
                    className='min-h-[220px] font-mono text-xs'
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Form>
      </div>
    </DialogComp>
  )
})

ReleaseEditDialog.displayName = 'ReleaseEditDialog'

export default ReleaseEditDialog
