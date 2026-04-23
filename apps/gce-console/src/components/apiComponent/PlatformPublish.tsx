import { memo, useCallback, useMemo, useState } from 'react'
import { useParams } from '@tanstack/react-router'
import {
  VersionReleaseCreateParamPrivacy,
  type BodyCreateOrUpdateVersionReleaseApiV1ReleaseResourceTypeUpdatePlatformPost,
  type VersionReleaseAccessCtrlCreateParam,
  type VersionReleaseCreateParam,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  assistantInfoGet,
  assistantUpdatePost,
  releaseByResourceTypeUpdatePlatformPost,
} from '@/servers/api/atai-agent-platform/v1/v1'
import {
  fileContentGet,
  fileUploadPublicPost,
} from '@/servers/api/atai-agent/system/file/file'
import {
  Alert,
  AlertDescription,
  Button,
  Checkbox,
  Collapsible,
  CollapsibleContent,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  RadioGroup,
  RadioGroupItem,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@gce/ui'
import SectionTitle from '@gce/ui/custom/section-title'
import { ChevronDown, CircleHelp, Info, PartyPopper, Save } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { isPreviewUrl } from '@/lib/file-preview'
import { formatDate, cn } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import { DatePicker } from '@/components/common/date-picker'
import OrgTreeDrillingTree from '@/features/space/member/components/drilling-tree/org-drilling-tree'
import OrgUserTreeDrillingTree from '@/features/space/member/components/drilling-tree/org-user-drilling-tree'
import UserLabelDrillingTree from '@/features/space/member/components/drilling-tree/user-label-drilling-tree'
import { API_TYPE } from './types'
import {
  buildPortalReleasePlatformConfig,
  createDefaultPortalPublishRangeState,
  hasEnabledPortalPublishRange,
  type PortalPublishRangeKey,
  type PortalPublishRangeState,
} from './utils/platform-publish'

type PortalCopyPolicy = 'template_usage' | 'no'
type WebAccessControl = 'public' | 'authed' | 'specified'

type PortalPlatformState = {
  enabled: boolean
  open: boolean
  copyPolicy: PortalCopyPolicy
  publishRange: PortalPublishRangeState
}

type ThirdPartyPlatformState = {
  enabled: boolean
  open: boolean
  appId: string
  appSecret: string
  callbackUrl: string
}

type WebPlatformState = {
  enabled: boolean
  open: boolean
  accessControl: WebAccessControl
  designatedUserIds: string[]
  designatedOrgIds: string[]
  designatedTagIds: string[]
}

type PlatformState = {
  portal: PortalPlatformState
  wecom: ThirdPartyPlatformState
  wxService: ThirdPartyPlatformState
  wxSubscribe: ThirdPartyPlatformState
  web: WebPlatformState
}

type PlatformPanelProps = {
  title: string
  checked: boolean
  open: boolean
  onCheckedChange: (checked: boolean) => void
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}

interface PlatformPublishProps {
  /**
   * API 类型，用于确定资源类型
   */
  type?: API_TYPE
}

const PlatformPanel = memo(function PlatformPanel({
  title,
  checked,
  open,
  onCheckedChange,
  onOpenChange,
  children,
}: PlatformPanelProps) {
  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      className='bg-card rounded-sm border'
    >
      <div
        role='button'
        tabIndex={0}
        onClick={() => onOpenChange(!open)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onOpenChange(!open)
          }
        }}
        className={cn(
          'flex w-full items-center gap-3 rounded-sm px-4 py-3 text-left transition-colors',
          'bg-primary/10 hover:bg-primary/15'
        )}
      >
        <Checkbox
          checked={checked}
          onCheckedChange={(val) => onCheckedChange(val === true)}
          onClick={(e) => e.stopPropagation()}
        />
        <span className='text-sm font-medium'>{title}</span>
        <CircleHelp className='text-muted-foreground size-4' />
        <ChevronDown
          className={cn(
            'ml-auto size-5 transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </div>

      <CollapsibleContent className='px-4 pb-4'>
        <div className='bg-background rounded-sm p-4'>{children}</div>
      </CollapsibleContent>
    </Collapsible>
  )
})

type RadioCardGroupOption = {
  value: string
  label: string
}

type CheckboxCardGroupOption<T extends string = string> = {
  value: T
  label: string
}

function RequiredLabel({ children }: { children: React.ReactNode }) {
  return (
    <Label className='block'>
      <span className='text-error mr-1'>*</span>
      {children}
    </Label>
  )
}

function RadioCardGroup({
  value,
  onChange,
  options,
  className,
}: {
  value: string
  onChange: (value: string) => void
  options: RadioCardGroupOption[]
  className?: string
}) {
  return (
    <RadioGroup
      value={value}
      onValueChange={onChange}
      className={cn('flex flex-wrap gap-3', className)}
    >
      {options.map((opt) => {
        const id = `radio-${opt.value}`
        return (
          <Label
            key={opt.value}
            htmlFor={id}
            className={cn(
              'flex cursor-pointer items-center gap-2 rounded-sm border px-4 py-3 text-sm',
              'bg-muted/40 hover:bg-muted/60'
            )}
          >
            <RadioGroupItem id={id} value={opt.value} />
            <span>{opt.label}</span>
            <CircleHelp className='text-muted-foreground ml-2 size-4' />
          </Label>
        )
      })}
    </RadioGroup>
  )
}

function CheckboxCardGroup<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: Record<T, boolean>
  onChange: (value: Record<T, boolean>) => void
  options: CheckboxCardGroupOption<T>[]
  className?: string
}) {
  return (
    <div className={cn('grid gap-3 md:grid-cols-3', className)}>
      {options.map((opt) => {
        const id = `checkbox-${opt.value}`
        return (
          <Label
            key={opt.value}
            htmlFor={id}
            className={cn(
              'flex cursor-pointer items-center gap-2 rounded-sm border px-4 py-3 text-sm',
              'bg-muted/40 hover:bg-muted/60'
            )}
          >
            <Checkbox
              id={id}
              checked={value[opt.value]}
              onCheckedChange={(checked) =>
                onChange({
                  ...value,
                  [opt.value]: checked === true,
                })
              }
            />
            <span>{opt.label}</span>
            <CircleHelp className='text-muted-foreground ml-auto size-4' />
          </Label>
        )
      })}
    </div>
  )
}

function MemberSelectorNote({
  value,
  onChange,
}: {
  value: Pick<
    WebPlatformState,
    'designatedUserIds' | 'designatedOrgIds' | 'designatedTagIds'
  >
  onChange: (
    value: Pick<
      WebPlatformState,
      'designatedUserIds' | 'designatedOrgIds' | 'designatedTagIds'
    >
  ) => void
}) {
  const { t } = useTranslation()
  const [tab, setTab] = useState<'user' | 'org' | 'tag'>('user')

  const handleUserChange = useCallback(
    (ids: string[]) => {
      onChange({
        designatedUserIds: ids,
        designatedOrgIds: value.designatedOrgIds,
        designatedTagIds: value.designatedTagIds,
      })
    },
    [onChange, value.designatedOrgIds, value.designatedTagIds]
  )

  const handleOrgChange = useCallback(
    (ids: string[]) => {
      onChange({
        designatedUserIds: value.designatedUserIds,
        designatedOrgIds: ids,
        designatedTagIds: value.designatedTagIds,
      })
    },
    [onChange, value.designatedUserIds, value.designatedTagIds]
  )

  const handleLabelChange = useCallback(
    (ids: string[]) => {
      onChange({
        designatedUserIds: value.designatedUserIds,
        designatedOrgIds: value.designatedOrgIds,
        designatedTagIds: ids,
      })
    },
    [onChange, value.designatedOrgIds, value.designatedUserIds]
  )

  return (
    <div className='mt-6'>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
        {/* <span className='text-sm font-medium'>
          {t('api.platformPublish.selectMembers')}
        </span> */}
        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as typeof tab)}
          className='w-auto'
        >
          <TabsList>
            <TabsTrigger value='user'>
              {t('api.platformPublish.user')}
            </TabsTrigger>
            <TabsTrigger value='org'>
              {t('api.platformPublish.org')}
            </TabsTrigger>
            <TabsTrigger value='tag'>
              {t('api.platformPublish.tag')}
            </TabsTrigger>
          </TabsList>
          <TabsContent value='user' className='mt-4'>
            <OrgUserTreeDrillingTree
              selectedData={value.designatedUserIds}
              onChange={handleUserChange}
            />
          </TabsContent>
          <TabsContent value='org' className='mt-4'>
            <OrgTreeDrillingTree
              selectedData={value.designatedOrgIds}
              onChange={handleOrgChange}
            />
          </TabsContent>
          <TabsContent value='tag' className='mt-4'>
            <UserLabelDrillingTree
              selectedData={value.designatedTagIds}
              onChange={handleLabelChange}
              enableMemberPreview
            />
          </TabsContent>
        </Tabs>
        {/* <span className='text-destructive text-sm'>
          {t('api.platformPublish.specifiedAccessTip')}
        </span> */}
      </div>
    </div>
  )
}

const createInitialPlatformState = (): PlatformState => ({
  portal: {
    enabled: false,
    open: false,
    copyPolicy: 'template_usage',
    publishRange: createDefaultPortalPublishRangeState(),
  },
  wecom: {
    enabled: false,
    open: false,
    appId: '',
    appSecret: '',
    callbackUrl: '',
  },
  wxService: {
    enabled: false,
    open: false,
    appId: '',
    appSecret: '',
    callbackUrl: '',
  },
  wxSubscribe: {
    enabled: false,
    open: false,
    appId: '',
    appSecret: '',
    callbackUrl: '',
  },
  web: {
    enabled: true,
    open: false,
    accessControl: 'public',
    designatedUserIds: [],
    designatedOrgIds: [],
    designatedTagIds: [],
  },
})

export default function PublishByPlatform({
  type = API_TYPE.ASSISTANT,
}: PlatformPublishProps) {
  const { t } = useTranslation()
  const params = useParams({ strict: false })
  const resourceId = params.id ? Number(params.id) : undefined
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id
  const [version, setVersion] = useState('')
  const [publishTime, setPublishTime] = useState<Date | undefined>(new Date())
  const [versionNotes, setVersionNotes] = useState('')
  const { toast } = useToast()
  const { confirm } = useConfirm()
  const [saving, setSaving] = useState(false)
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [platform, setPlatform] = useState<PlatformState>(
    createInitialPlatformState
  )

  const updatePlatform = useCallback(
    <K extends keyof PlatformState>(
      key: K,
      patch: Partial<PlatformState[K]>
    ) => {
      setPlatform((prev) => ({
        ...prev,
        [key]: {
          ...prev[key],
          ...patch,
        },
      }))
    },
    []
  )

  const portalCopyPolicyOptions = useMemo<RadioCardGroupOption[]>(
    () => [
      { value: 'template_usage', label: t('api.platformPublish.allowCopy') },
      { value: 'no', label: t('api.platformPublish.denyCopy') },
    ],
    [t]
  )

  const portalPublishRangeOptions = useMemo<
    CheckboxCardGroupOption<PortalPublishRangeKey>[]
  >(
    () => [
      {
        value: 'agentSquare',
        label: t('api.platformPublish.agentSquare'),
      },
      {
        value: 'aiPortalPc',
        label: t('api.platformPublish.aiPortalPc'),
      },
      {
        value: 'aiPortalMobile',
        label: t('api.platformPublish.aiPortalMobile'),
      },
    ],
    [t]
  )

  const webAccessControlOptions = useMemo<RadioCardGroupOption[]>(
    () => [
      { value: 'public', label: t('api.platformPublish.publicAccess') },
      { value: 'authed', label: t('api.platformPublish.authedAccess') },
      { value: 'specified', label: t('api.platformPublish.specifiedAccess') },
    ],
    [t]
  )

  const isThirdPartyConfigIncomplete = useCallback(
    (p: ThirdPartyPlatformState) => {
      return !p.appId.trim() || !p.appSecret.trim() || !p.callbackUrl.trim()
    },
    []
  )

  const versionNotesCountText = useMemo(
    () =>
      t('api.platformPublish.versionNotesCount', {
        count: versionNotes.length,
      }),
    [versionNotes.length, t]
  )

  // 将平台状态转换为接口所需的格式
  const convertPlatformToApiFormat =
    useCallback((): VersionReleaseCreateParam['releasePlatform'] => {
      const result: VersionReleaseCreateParam['releasePlatform'] = {}

      // 门户平台
      if (platform.portal.enabled) {
        result['AI_gateway'] = buildPortalReleasePlatformConfig(
          platform.portal.copyPolicy,
          platform.portal.publishRange
        )
      }

      // 企业微信
      if (platform.wecom.enabled) {
        result['WeCom'] = {
          AppID: platform.wecom.appId,
          AppSecret: platform.wecom.appSecret,
          callbackUrl: platform.wecom.callbackUrl,
        }
      }

      // 微信公众号（服务号）
      if (platform.wxService.enabled) {
        result['WeChatServiceAccount'] = {
          AppID: platform.wxService.appId,
          AppSecret: platform.wxService.appSecret,
          CallbackUrl: platform.wxService.callbackUrl,
        }
      }

      // 微信公众号（订阅号）
      if (platform.wxSubscribe.enabled) {
        result['WeChatSubscription'] = {
          AppID: platform.wxSubscribe.appId,
          AppSecret: platform.wxSubscribe.appSecret,
          CallbackUrl: platform.wxSubscribe.callbackUrl,
        }
      }

      return result
    }, [platform])

  const convertWebAccessToPrivacy = useCallback(() => {
    if (!platform.web.enabled) return VersionReleaseCreateParamPrivacy.NUMBER_2
    switch (platform.web.accessControl) {
      case 'public':
        return VersionReleaseCreateParamPrivacy.NUMBER_1
      case 'specified':
        return VersionReleaseCreateParamPrivacy.NUMBER_3
      case 'authed':
      default:
        return VersionReleaseCreateParamPrivacy.NUMBER_2
    }
  }, [platform.web.accessControl, platform.web.enabled])

  const buildAccessControlList =
    useCallback((): VersionReleaseAccessCtrlCreateParam[] => {
      if (!platform.web.enabled) return []
      if (platform.web.accessControl !== 'specified') return []

      const toMemberIds = (ids: string[]) => {
        const uniq = new Set<string>()
        for (const raw of ids) {
          const id = raw.trim()
          if (!id) continue
          uniq.add(id)
        }
        return [...uniq]
      }

      const userIds = toMemberIds(platform.web.designatedUserIds)
      const orgIds = toMemberIds(platform.web.designatedOrgIds)
      const tagIds = toMemberIds(platform.web.designatedTagIds)

      return [
        ...userIds.map((memberId) => ({
          memberType: 1,
          memberId: memberId,
        })),
        ...orgIds.map((memberId) => ({
          memberType: 2,
          memberId: memberId,
        })),
        ...tagIds.map((memberId) => ({
          memberType: 3,
          memberId: memberId,
        })),
      ]
    }, [
      platform.web.accessControl,
      platform.web.designatedOrgIds,
      platform.web.designatedTagIds,
      platform.web.designatedUserIds,
      platform.web.enabled,
    ])

  const resolveLogoIdFromValue = useCallback((logoValue?: string | null) => {
    const normalizedLogoValue = String(logoValue ?? '').trim()
    if (!normalizedLogoValue) return ''

    const looksLikeUrl =
      isPreviewUrl(normalizedLogoValue) ||
      normalizedLogoValue.startsWith('/') ||
      /^https?:\/\//i.test(normalizedLogoValue)

    if (!looksLikeUrl) {
      return normalizedLogoValue
    }

    try {
      const parsedUrl = new URL(normalizedLogoValue, window.location.origin)
      return parsedUrl.searchParams.get('id')?.trim() || ''
    } catch {
      return ''
    }
  }, [])

  const syncAssistantLogoToPublic = useCallback(async () => {
    if (type !== API_TYPE.ASSISTANT || !spaceId || !resourceId) {
      return
    }

    const { data: assistantData, error: assistantError } =
      await assistantInfoGet({
        assistant_id: resourceId,
        space_id: spaceId,
      })
    if (assistantError) {
      throw assistantError
    }

    const logoId = resolveLogoIdFromValue(assistantData?.logo)
    if (!logoId) {
      return
    }

    const { data: logoBlob, error: logoFetchError } = await fileContentGet(
      { id: logoId },
      { responseType: 'blob' }
    )
    const logoBlobData = logoBlob as Blob | undefined
    if (logoFetchError || !logoBlobData) {
      throw logoFetchError ?? new Error('助手Logo读取失败')
    }

    const extensionByMimeType: Record<string, string> = {
      'image/png': 'png',
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/gif': 'gif',
      'image/webp': 'webp',
      'image/svg+xml': 'svg',
    }
    const logoFileExtension = extensionByMimeType[logoBlobData.type] ?? 'png'

    const formData = new FormData()
    formData.append(
      'file',
      logoBlobData,
      `assistant-logo-${resourceId}.${logoFileExtension}`
    )

    const { data: uploadData, error: uploadError } = await fileUploadPublicPost(
      formData as unknown as { file: Blob },
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    )
    const publicLogoId = (
      uploadData as { result?: string } | undefined
    )?.result?.trim()
    if (uploadError || !publicLogoId) {
      throw uploadError ?? new Error('助手Logo公共上传失败')
    }

    const { error: updateError } = await assistantUpdatePost({
      spaceId,
      assistantId: resourceId,
      logo: publicLogoId,
    })
    if (updateError) {
      throw updateError
    }
  }, [resourceId, resolveLogoIdFromValue, spaceId, type])

  // 保存发布配置
  const handleSave = useCallback(async () => {
    // 参数校验
    if (!spaceId || !resourceId) {
      toast.error(t('api.platformPublish.paramError'), {
        description: t('api.platformPublish.missingParams'),
      })
      return
    }

    if (!version.trim()) {
      toast.error(t('api.platformPublish.versionInfoIncomplete'), {
        description: t('api.platformPublish.pleaseInputVersion'),
      })
      return
    }

    if (
      platform.portal.enabled &&
      !hasEnabledPortalPublishRange(platform.portal.publishRange)
    ) {
      toast.error(t('api.platformPublish.publishRangeRequired'), {
        description: t('api.platformPublish.publishRangeRequiredDesc'),
      })
      return
    }

    // 检查是否有启用的平台
    const hasEnabledPublishPlatform =
      platform.portal.enabled ||
      platform.wecom.enabled ||
      platform.wxService.enabled ||
      platform.wxSubscribe.enabled

    if (!hasEnabledPublishPlatform) {
      const confirmed = await new Promise<boolean>((resolve) => {
        confirm({
          title: t('api.platformPublish.noPlatformEnabled'),
          desc: t('api.platformPublish.noPlatformEnabledDesc'),
          confirmText: t('api.platformPublish.continueSave'),
          cancelBtnText: t('common.cancel'),
          onOk: () => resolve(true),
          onCancel: () => resolve(false),
        })
      })

      if (!confirmed) return
    }

    // 检查第三方平台配置完整性
    const incompletePlatforms: string[] = []
    if (
      platform.wecom.enabled &&
      isThirdPartyConfigIncomplete(platform.wecom)
    ) {
      incompletePlatforms.push(t('api.platformPublish.wecom'))
    }
    if (
      platform.wxService.enabled &&
      isThirdPartyConfigIncomplete(platform.wxService)
    ) {
      incompletePlatforms.push(t('api.platformPublish.wxService'))
    }
    if (
      platform.wxSubscribe.enabled &&
      isThirdPartyConfigIncomplete(platform.wxSubscribe)
    ) {
      incompletePlatforms.push(t('api.platformPublish.wxSubscribe'))
    }

    if (incompletePlatforms.length > 0) {
      const confirmed = await new Promise<boolean>((resolve) => {
        confirm({
          title: t('api.platformPublish.configIncompleteTitle'),
          desc: t('api.platformPublish.configIncompleteDesc', {
            platforms: incompletePlatforms.join('、'),
          }),
          confirmText: t('api.platformPublish.continueSave'),
          cancelBtnText: t('common.cancel'),
          onOk: () => resolve(true),
          onCancel: () => resolve(false),
        })
      })

      if (!confirmed) return
    }

    setSaving(true)

    try {
      if (type === API_TYPE.ASSISTANT) {
        try {
          await syncAssistantLogoToPublic()
        } catch (syncError) {
          toast.warning('助手Logo公共化失败，本次发布将继续', {
            description:
              syncError instanceof Error
                ? syncError.message
                : t('requestAPI.unknownError'),
          })
        }
      }

      // 构造请求参数
      const releasePlatform = convertPlatformToApiFormat()
      const requestBody: BodyCreateOrUpdateVersionReleaseApiV1ReleaseResourceTypeUpdatePlatformPost =
        {
          params: {
            versionName: version.trim(),
            releaseTime: formatDate(publishTime ?? new Date(), 'YYYY-MM-DD'),
            description: versionNotes.trim() ? versionNotes.trim() : undefined,
            releasePlatform,
            privacy: convertWebAccessToPrivacy(),
            accessControlList: buildAccessControlList(),
          },
          space_id: spaceId,
          resource_id: resourceId,
        }

      // 确定资源类型
      let resourceType: 'assistant' | 'work_flow' | 'skill' | 'tool'
      switch (type) {
        case API_TYPE.ASSISTANT:
          resourceType = 'assistant'
          break
        case API_TYPE.FLOW:
          resourceType = 'work_flow'
          break
        case API_TYPE.SKILL:
          resourceType = 'skill'
          break
        default:
          resourceType = 'assistant'
      }

      // 调用接口保存发布版本
      const { error } = await releaseByResourceTypeUpdatePlatformPost(
        resourceType,
        requestBody
      )

      if (!error) {
        setReviewDialogOpen(true)
      }
    } catch (error) {
      toast.error(t('api.platformPublish.saveError'), {
        description:
          error instanceof Error ? error.message : t('requestAPI.unknownError'),
      })
    } finally {
      setSaving(false)
    }
  }, [
    spaceId,
    resourceId,
    version,
    publishTime,
    versionNotes,
    platform,
    type,
    toast,
    confirm,
    isThirdPartyConfigIncomplete,
    convertPlatformToApiFormat,
    convertWebAccessToPrivacy,
    buildAccessControlList,
    syncAssistantLogoToPublic,
    t,
  ])

  return (
    <section className='max-w-[1200px] flex-grow pb-20'>
      <div className='bg-background rounded-sm p-6'>
        {/* 顶部操作栏 */}
        <div className='mb-6 flex items-center justify-between'>
          <SectionTitle>
            <div className='flex items-center gap-2'>
              <Info className='text-primary size-4' />
              {t('api.platformPublish.versionInfo')}
            </div>
          </SectionTitle>
          <Button
            onClick={handleSave}
            disabled={saving}
            className='flex items-center gap-2'
          >
            <Save className='size-4' />
            {saving
              ? t('api.platformPublish.saving')
              : t('api.platformPublish.save')}
          </Button>
        </div>

        <div className='grid grid-cols-2 gap-6'>
          <div className='space-y-2'>
            <RequiredLabel>
              {t('api.platformPublish.versionNumber')}
            </RequiredLabel>
            <Input
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder={
                t('common.pleaseInput') + t('api.platformPublish.versionNumber')
              }
            />
          </div>

          <div className='space-y-2'>
            <Label>{t('api.platformPublish.publishTime')}</Label>
            <DatePicker
              selected={publishTime}
              onSelect={setPublishTime}
              placeholder={
                t('common.pleaseSelect') + t('api.platformPublish.publishTime')
              }
              className='w-full'
              disabled
            />
          </div>

          <div className='col-span-2 space-y-2'>
            <Label>{t('api.platformPublish.versionNotes')}</Label>
            <div className='relative'>
              <Textarea
                value={versionNotes}
                onChange={(e) => setVersionNotes(e.target.value)}
                maxLength={500}
                placeholder={
                  t('common.pleaseInput') +
                  t('api.platformPublish.versionNotes')
                }
                className='min-h-[120px] pr-16'
              />
              <div className='text-muted-foreground pointer-events-none absolute right-3 bottom-3 text-xs'>
                {versionNotesCountText}
              </div>
            </div>
          </div>
        </div>

        <div className='mt-10'>
          <SectionTitle className='mb-6'>
            <div className='flex items-center gap-2'>
              <Info className='text-primary size-4' />
              {t('api.platformPublish.webConfig')}
            </div>
          </SectionTitle>

          <div className='bg-card space-y-6 rounded-sm border p-6'>
            <div className='space-y-6'>
              <div>
                <Label className='mb-3 block'>
                  {t('api.platformPublish.accessControl')}
                </Label>
                <RadioCardGroup
                  value={platform.web.accessControl}
                  onChange={(accessControl) =>
                    updatePlatform('web', {
                      accessControl: accessControl as WebAccessControl,
                    })
                  }
                  options={webAccessControlOptions}
                />
              </div>

              {platform.web.accessControl === 'specified' && (
                <MemberSelectorNote
                  value={platform.web}
                  onChange={(value) => updatePlatform('web', value)}
                />
              )}
            </div>
          </div>
        </div>

        <div className='mt-10'>
          <SectionTitle className='mb-6'>
            <div className='flex items-center gap-2'>
              <Info className='text-primary size-4' />
              {t('api.platformPublish.publishPlatform')}
            </div>
          </SectionTitle>

          <div className='space-y-3'>
            <PlatformPanel
              title={t('api.platformPublish.portal')}
              checked={platform.portal.enabled}
              open={platform.portal.open}
              onCheckedChange={(enabled) =>
                updatePlatform('portal', {
                  enabled,
                  ...(enabled && { open: true }),
                })
              }
              onOpenChange={(open) => updatePlatform('portal', { open })}
            >
              <div className='space-y-6'>
                <div>
                  <Label className='mb-3 block'>
                    {t('api.platformPublish.portalPublishRange')}
                  </Label>
                  <CheckboxCardGroup
                    value={platform.portal.publishRange}
                    onChange={(publishRange) =>
                      updatePlatform('portal', { publishRange })
                    }
                    options={portalPublishRangeOptions}
                  />
                </div>

                <div>
                  <Label className='mb-3 block'>
                    {t('api.platformPublish.portalCopyPolicy')}
                  </Label>
                  <RadioCardGroup
                    value={platform.portal.copyPolicy}
                    onChange={(copyPolicy) =>
                      updatePlatform('portal', {
                        copyPolicy: copyPolicy as PortalCopyPolicy,
                      })
                    }
                    options={portalCopyPolicyOptions}
                    className='grid md:grid-cols-2'
                  />
                </div>
              </div>
            </PlatformPanel>

            <PlatformPanel
              title={t('api.platformPublish.wecom')}
              checked={platform.wecom.enabled}
              open={platform.wecom.open}
              onCheckedChange={(enabled) =>
                updatePlatform('wecom', {
                  enabled,
                  ...(enabled && { open: true }),
                })
              }
              onOpenChange={(open) => updatePlatform('wecom', { open })}
            >
              <div className='grid grid-cols-2 gap-6'>
                <div className='space-y-2'>
                  <RequiredLabel>
                    {t('api.platformPublish.appId')}
                  </RequiredLabel>
                  <Input
                    value={platform.wecom.appId}
                    onChange={(e) =>
                      updatePlatform('wecom', { appId: e.target.value })
                    }
                    placeholder={
                      t('common.pleaseInput') + t('api.platformPublish.appId')
                    }
                  />
                </div>
                <div className='space-y-2'>
                  <RequiredLabel>
                    {t('api.platformPublish.appSecret')}
                  </RequiredLabel>
                  <Input
                    value={platform.wecom.appSecret}
                    onChange={(e) =>
                      updatePlatform('wecom', { appSecret: e.target.value })
                    }
                    placeholder={
                      t('common.pleaseInput') +
                      t('api.platformPublish.appSecret')
                    }
                  />
                </div>
                <div className='col-span-2 space-y-2'>
                  <RequiredLabel>
                    {t('api.platformPublish.callbackUrl')}
                  </RequiredLabel>
                  <Input
                    value={platform.wecom.callbackUrl}
                    onChange={(e) =>
                      updatePlatform('wecom', { callbackUrl: e.target.value })
                    }
                    placeholder='https://example.com/callback'
                  />
                </div>
              </div>

              {platform.wecom.open &&
                isThirdPartyConfigIncomplete(platform.wecom) && (
                  <Alert className='mt-4 border-yellow-200 bg-yellow-50 text-yellow-900'>
                    <AlertDescription>
                      {t('api.platformPublish.configIncomplete')}
                    </AlertDescription>
                  </Alert>
                )}
            </PlatformPanel>

            <PlatformPanel
              title={t('api.platformPublish.wxService')}
              checked={platform.wxService.enabled}
              open={platform.wxService.open}
              onCheckedChange={(enabled) =>
                updatePlatform('wxService', {
                  enabled,
                  ...(enabled && { open: true }),
                })
              }
              onOpenChange={(open) => updatePlatform('wxService', { open })}
            >
              <div className='grid grid-cols-2 gap-6'>
                <div className='space-y-2'>
                  <RequiredLabel>
                    {t('api.platformPublish.appId')}
                  </RequiredLabel>
                  <Input
                    value={platform.wxService.appId}
                    onChange={(e) =>
                      updatePlatform('wxService', { appId: e.target.value })
                    }
                    placeholder={
                      t('common.pleaseInput') + t('api.platformPublish.appId')
                    }
                  />
                </div>
                <div className='space-y-2'>
                  <RequiredLabel>
                    {t('api.platformPublish.appSecret')}
                  </RequiredLabel>
                  <Input
                    value={platform.wxService.appSecret}
                    onChange={(e) =>
                      updatePlatform('wxService', { appSecret: e.target.value })
                    }
                    placeholder={
                      t('common.pleaseInput') +
                      t('api.platformPublish.appSecret')
                    }
                  />
                </div>
                <div className='col-span-2 space-y-2'>
                  <RequiredLabel>
                    {t('api.platformPublish.callbackUrl')}
                  </RequiredLabel>
                  <Input
                    value={platform.wxService.callbackUrl}
                    onChange={(e) =>
                      updatePlatform('wxService', {
                        callbackUrl: e.target.value,
                      })
                    }
                    placeholder='https://example.com/callback'
                  />
                </div>
              </div>

              {platform.wxService.open &&
                isThirdPartyConfigIncomplete(platform.wxService) && (
                  <Alert className='mt-4 border-yellow-200 bg-yellow-50 text-yellow-900'>
                    <AlertDescription>
                      {t('api.platformPublish.configIncomplete')}
                    </AlertDescription>
                  </Alert>
                )}
            </PlatformPanel>

            <PlatformPanel
              title={t('api.platformPublish.wxSubscribe')}
              checked={platform.wxSubscribe.enabled}
              open={platform.wxSubscribe.open}
              onCheckedChange={(enabled) =>
                updatePlatform('wxSubscribe', {
                  enabled,
                  ...(enabled && { open: true }),
                })
              }
              onOpenChange={(open) => updatePlatform('wxSubscribe', { open })}
            >
              <div className='grid grid-cols-2 gap-6'>
                <div className='space-y-2'>
                  <RequiredLabel>
                    {t('api.platformPublish.appId')}
                  </RequiredLabel>
                  <Input
                    value={platform.wxSubscribe.appId}
                    onChange={(e) =>
                      updatePlatform('wxSubscribe', { appId: e.target.value })
                    }
                    placeholder={
                      t('common.pleaseInput') + t('api.platformPublish.appId')
                    }
                  />
                </div>
                <div className='space-y-2'>
                  <RequiredLabel>
                    {t('api.platformPublish.appSecret')}
                  </RequiredLabel>
                  <Input
                    value={platform.wxSubscribe.appSecret}
                    onChange={(e) =>
                      updatePlatform('wxSubscribe', {
                        appSecret: e.target.value,
                      })
                    }
                    placeholder={
                      t('common.pleaseInput') +
                      t('api.platformPublish.appSecret')
                    }
                  />
                </div>
                <div className='col-span-2 space-y-2'>
                  <RequiredLabel>
                    {t('api.platformPublish.callbackUrl')}
                  </RequiredLabel>
                  <Input
                    value={platform.wxSubscribe.callbackUrl}
                    onChange={(e) =>
                      updatePlatform('wxSubscribe', {
                        callbackUrl: e.target.value,
                      })
                    }
                    placeholder='https://example.com/callback'
                  />
                </div>
              </div>

              {platform.wxSubscribe.open &&
                isThirdPartyConfigIncomplete(platform.wxSubscribe) && (
                  <Alert className='mt-4 border-yellow-200 bg-yellow-50 text-yellow-900'>
                    <AlertDescription>
                      {t('api.platformPublish.configIncomplete')}
                    </AlertDescription>
                  </Alert>
                )}
            </PlatformPanel>
          </div>
        </div>
      </div>

      {/* 审核提示弹窗 */}
      <Dialog
        open={reviewDialogOpen}
        onOpenChange={(open) => {
          setReviewDialogOpen(open)
          if (!open) {
            // 关闭弹窗时清除参数
            setVersion('')
            setPublishTime(undefined)
            setVersionNotes('')
            setPlatform(createInitialPlatformState())
          }
        }}
      >
        <DialogContent className='sm:max-w-[480px]'>
          <DialogHeader>
            <DialogTitle>
              {t('api.platformPublish.reviewDialogTitle')}
            </DialogTitle>
          </DialogHeader>
          <div className='flex flex-col items-center py-8'>
            {/* 平台图标 */}
            {/* <div className='mb-6 flex items-center gap-3'>
              <div className='flex size-10 items-center justify-center rounded-sm bg-[#2BAD31]'>
                <svg viewBox='0 0 24 24' className='size-6 text-white' fill='currentColor'>
                  <path d='M8.5 2C4.9 2 2 4.5 2 7.5c0 1.8 1 3.4 2.5 4.3-.1.5-.4 1.4-.4 1.4s-.1.3.2.3c.2 0 .7-.3 1.2-.6.8.4 1.7.6 2.7.6 1.5 0 2.8-.5 3.8-1.3-.1-.4-.2-.9-.2-1.4 0-3.3 3.1-6 7-6 .5 0 1 0 1.5.1C19.1 3.3 14.2 2 8.5 2zm7 7c-3.3 0-6 2.2-6 5s2.7 5 6 5c.6 0 1.2-.1 1.7-.2.4.3.9.5 1.1.5.3 0 .2-.3.2-.3s-.3-.8-.4-1.3c1.3-.7 2.2-2 2.2-3.4 0-2.8-2.7-5-6-5z' />
                </svg>
              </div>
              <div className='flex size-10 items-center justify-center rounded-sm bg-[#07C160]'>
                <svg viewBox='0 0 24 24' className='size-6 text-white' fill='currentColor'>
                  <path d='M8.5 2C4.9 2 2 4.5 2 7.5c0 1.8 1 3.4 2.5 4.3-.1.5-.4 1.4-.4 1.4s-.1.3.2.3c.2 0 .7-.3 1.2-.6.8.4 1.7.6 2.7.6 1.5 0 2.8-.5 3.8-1.3-.1-.4-.2-.9-.2-1.4 0-3.3 3.1-6 7-6 .5 0 1 0 1.5.1C19.1 3.3 14.2 2 8.5 2zm7 7c-3.3 0-6 2.2-6 5s2.7 5 6 5c.6 0 1.2-.1 1.7-.2.4.3.9.5 1.1.5.3 0 .2-.3.2-.3s-.3-.8-.4-1.3c1.3-.7 2.2-2 2.2-3.4 0-2.8-2.7-5-6-5z' />
                </svg>
              </div>
            </div> */}
            {/* 标题 */}
            <div className='mb-3 flex items-center gap-2 text-lg font-medium'>
              <PartyPopper className='text-primary size-5' />
              <span>{t('api.platformPublish.reviewSubmitted')}</span>
            </div>
            {/* 描述 */}
            <p className='text-muted-foreground text-center text-sm'>
              {t('api.platformPublish.reviewDescription')}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
