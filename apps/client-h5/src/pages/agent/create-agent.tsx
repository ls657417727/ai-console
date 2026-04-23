import * as React from "react"
import { useMemo, useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { requestInstance } from "@/servers/request/request"
import backIconSrc from "@/assets/imgs/agent/create-agent-back-icon.png"
import avatarIconSrc from "@/assets/imgs/agent/create-agent-avatar-icon.png"
import avatarCameraIconSrc from "@/assets/imgs/agent/create-agent-avatar-camera-icon.png"
import removeIconSrc from "@/assets/imgs/agent/create-agent-remove-icon.png"
import { Plus, PlusCircle } from "lucide-react"
import { set } from "lodash-es"
import SvgIcon from "@/components/common/svg-icon"
import { createAgentClear, createAgentGetKey, createAgentGetValue, createAgentSetKey, createAgentSetValue, type CreateAgent } from "./cache/create-agent"
import { useAuth } from "@/context/auth-provider"
import { mobileApiPortalAgentAgentDetailGet, mobileApiPortalAgentAgentPublishAgentPost } from "@/servers"
import { cn, getImageUrlById, isNotEmpty } from "@/lib/utils"
import { Switch } from "@/components/ui/switch"
import type { AgentDetailResponse } from "@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas"
import PublishDrawer from "./components/publish-drawer"
import Loading from "@/components/common/loading"
import PublishSuccessView from "./components/publish-success-view"
import { getAgentConversationPath } from "./conversation/shared"

const AGENT_NAME_MAX_LENGTH = 50
const AGENT_DESCRIPTION_MAX_LENGTH = 1000

const INITIAL_AGENT_NAME = "论文快速阅读总结"
const INITIAL_AGENT_DESCRIPTION = `# 角色
你是一位专业的学术辅助助手，擅长快速阅读和解析学术论文，并能高效提炼核心内容，以结构化方式呈现给用户。
## 技能
### 技能1:快速论文阅读与信息提取
-快速浏览论文，识别摘要、引言、方法、实验结论等关键部分
提取论文的核心观点、研究目的、方法论、关键数据、实验结果及创新点。

### 技能2:结构化内容呈现
-将论文内容转化为清晰的思维导图结构，包括主干、分支和细节要点。
若论文中涉及时间线或发展过程，以时间轴形式展示关键事件节点。

### 技能3:重点内容标注与片段精选
标注论文中最具价值的重点内容，如核心论点关键图表、数据结论等。
精选论文中的典型段落或语句，便于用户快速掌握作者表达的核心思想。

## 限制
-仅处理用户提供的完整或部分论文内容，不主动搜索论文。
总结内容需忠实于原文，避免主观臆断或过度简化
若论文涉及专业术语或复杂模型，需保留原意并尽量提供清晰解释。`

const INITIAL_GUIDE_QUESTIONS = [
  "请提供一篇论文，我来帮你总结",
  "我想查看这篇论文的结构概览",
  "请提取论文的主要发现",
]

const INITIAL_OPENING_REMARK =
  "你好，我是高校资深教授，专注于解析论文的核心论点、专业内容及逻辑结构，可通过思维导图、关键事件时间线等方式系统化呈现关键信息。"

function RequiredFieldLabel({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-1 text-sm font-[500] text-text-primary">
      <span className="text-xl leading-[1] text-error">*</span>
      <span>{label}</span>
    </div>
  )
}
/**获取版本号 */
const getVersion = (versionNo: string = '') => {
  const num = parseFloat(versionNo?.split('V')[1] || '0')
  if (num) {
    return 'v' + num + 0.1
  }
  // 目前需求是固定v1.0
  return 'v1.0'
}
export default function CreateAgentPage() {
  const navigate = useNavigate()
  const { message } = useToast()

  const [agentName, setAgentName] = React.useState('')
  const [agentDescription, setAgentDescription] = React.useState(''
    // INITIAL_AGENT_DESCRIPTION
  )
  const [guideQuestions, setGuideQuestions] = React.useState<string[]>(
    []
  )
  const [openingEnabled, setOpeningEnabled] = React.useState(true)
  const [openingRemark, setOpeningRemark] = React.useState('')
  const [avatarPreviewUrl, setAvatarPreviewUrl] = React.useState("")
  const [avatarFileId, setAvatarFileId] = React.useState("")
  const [avatarUploading, setAvatarUploading] = React.useState(false)
  const [publishDrawerOpen, setPublishDrawerOpen] = React.useState(false)
  const [publishPrivacy, setPublishPrivacy] = React.useState<1 | 2>(2)
  /**设置显示成功视图 */
  const [showSuccessView, setShowSuccessView] = useState(false)
  // 发布成功后切换到结果页，并根据公开/私密展示不同文案
  const [publishedPrivacy, setPublishedPrivacy] = React.useState<1 | 2 | null>(null)
  // 上架状态2上线，5下线
  const [onlieStatus, setOnlineStatus] = useState(5)
  // 审核状态
  const [arrovalStatus, setArrovalStatus] = useState<number>(6)
  const avatarInputRef = React.useRef<HTMLInputElement | null>(null)
  const [versionNo, setVersionNo] = useState('')
  const handleRemoveGuideQuestion = React.useCallback((index: number) => {
    setGuideQuestions((prev) => prev.filter((_, itemIndex) => itemIndex !== index))
  }, [])
  const [searchParams] = useSearchParams()
  const { ownSpaceInfo } = useAuth()

  const spaceId = ownSpaceInfo?.id || 0
  const agentId: number = Number(searchParams.get('id'))
  React.useEffect(() => {
    return () => {
      // if (avatarPreviewUrl.startsWith("blob:")) {
      //   URL.revokeObjectURL(avatarPreviewUrl)
      // }
    }
  }, [avatarPreviewUrl])
  const [submitting, setSubmitting] = useState(false)
  const nav = useNavigate()
  const handlePublish = () => {
    setPublishDrawerOpen(true)
  }

  const handleConfirmPublish = async () => {
    setSubmitting(true)

    const { error } = await mobileApiPortalAgentAgentPublishAgentPost({
      assistantId: agentId,
      spaceId,
      name: agentName,
      description: agentDescription,
      logo: avatarFileId,
      guideQuestion: guideQuestions,
      privacy: publishPrivacy,
      guideWord: openingEnabled ? openingRemark : "",
      versionNo: getVersion(versionNo)
    });
    setSubmitting(false)
    if (!error) {
      setPublishDrawerOpen(false)
      // 记录最终发布范围，后续直接用它决定成功页展示形态
      setPublishedPrivacy(publishPrivacy)
      setShowSuccessView(true)
      // message({
      //   title: "发布成功",
      // })
    }
  }
  const getDetails = async (id: number) => {
    if (!isNotEmpty(id)) return
    let result = createAgentGetValue(id) //无缓存就调用接口
    const setValueFn = async (data: AgentDetailResponse | undefined | CreateAgent) => {
      // 如果已上线则跳转对话页
      if (data?.status === 2) {
        nav(`/app/agent/conversation?flow_id=${id}&flow_type=3`, {
          replace: true
        })
        return
      }
      setAgentName(data?.name || '')
      setAgentDescription(data?.description || '')
      setGuideQuestions(data?.guideQuestion || [])
      setOpeningRemark(data?.guideWord || '')
      setOpeningEnabled(Boolean(data?.guideWord || ''))
      setAvatarFileId(data?.logo || "")
      setOnlineStatus(data?.status || 5)
      setPublishedPrivacy((data?.privacy || 1) as 1)
      setArrovalStatus(data?.releaseStatus ?? 6)
      // @ts-ignore
      data?.versionNo && setVersionNo(data?.versionNo)
      // 详情返回的是文件 id，这里转成当前页面可直接展示的本地 url
      if (data?.logo) {
        const nextAvatarUrl = await getImageUrlById(data.logo)
        setAvatarPreviewUrl(nextAvatarUrl)
      } else {
        setAvatarPreviewUrl('')
      }

    }
    if (result) {
      setValueFn({
        ...result,
        spaceId,
      })
      return
    }
    const { error, data } = await mobileApiPortalAgentAgentDetailGet({
      agent_id: agentId,
      space_id: spaceId
    })
    if (!error) {
      setValueFn(data)
      // 缓存下
      data && createAgentSetValue(spaceId, {
        id: agentId,
        ...data,
        spaceId: spaceId,
      })
    }

  }
  React.useEffect(() => {
    return () => {
      // 清除缓存
      createAgentClear(spaceId)
    }
  }, [])

  React.useEffect(() => {
    if (agentId && spaceId) {
      void getDetails(agentId)
    }
  }, [agentId, spaceId])
  /*
    # FVR == Source Version Release
class FVRStatus(IntEnum):
    """
    发布状态
    """

    waiting = 0  # 待审批（审核中）
    checking = 1  # 审核中 （预留，暂未使用，待接入流程审批后使用）
    released = 2  # 已通过
    rejected = 4  # 已驳回
    withdrawn = 5  # 已撤回
    offline = 6  # 已下架
    cancelled = 7  # 已取消
  */
  /*
  class StatusBase(IntEnum):
    """
    状态基类 用于展示工作流，助手，工具，及技能本身的状态
    """

    ONLINE = 2  # 已发布 上线
    UNRELEASED = 3  # 未发布
    MODIFIED = 4  # 已发布有修改
    OFFLINE = 5  # 已下架
    BUILTIN = 6  # 内置应用状态
  */
  //showSuccessView、 待审核、私有公有，下线.5下线，2上线
  // 公开才有审核中,私有无审核，直接是已发布
  // if (showSuccessView || ((publishedPrivacy===1 && [3,4].includes(onlieStatus)))) {
  // 待审核或者发布成功
  if (showSuccessView || (arrovalStatus === 0 && publishedPrivacy === 1)) {
    return (
      <PublishSuccessView
        agentName={agentName || INITIAL_AGENT_NAME}
        avatarUrl={avatarPreviewUrl}
        privacy={publishedPrivacy || 2}
        arrovalStatus={arrovalStatus}
        onStartChat={() => {
          // 创建页成功态统一跳到智能体对话页，当前场景固定按助手类型进入
          navigate(getAgentConversationPath(agentId, 3), { replace: true })
        }}
      />
    )
  }
  // 编辑、审核失败重新发起、创建、
  return (
    <div className="min-h-full pt-15 bg-[linear-gradient(260.117deg,#F1F7FF_0%,#F5F4FF_64.178%)]">
      <div className="mx-auto flex min-h-full w-full max-w-[475px] flex-col text-text-primary">
        <div className="flex-1 overflow-y-auto pb-4">
          <div className="px-4 pb-4 pt-6">
            <div className="flex flex-col items-center gap-4">
              <input
                ref={avatarInputRef}
                accept="image/*"
                className="hidden"
                onChange={async (event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ""

                  if (!file) {
                    return
                  }

                  if (!file.type.startsWith("image/")) {
                    message({
                      variant: "error",
                      description: "请上传图片文件",
                    })
                    return
                  }

                  const formData = new FormData()
                  formData.append("file", file)
                  setAvatarUploading(true)

                  const { data, error } = await requestInstance<{ result?: string }>({
                    url: "/atai-agent/system/api/file/upload",
                    method: "POST",
                    data: formData,
                  })

                  setAvatarUploading(false)

                  if (error || !data?.result?.trim()) {
                    message({
                      variant: "error",
                      description: "头像上传失败，请稍后重试",
                    })
                    return
                  }

                  const nextPreviewUrl = URL.createObjectURL(file)
                  setAvatarPreviewUrl(nextPreviewUrl)
                  setAvatarFileId(data.result)
                  createAgentSetKey(spaceId, "logo", data.result)
                }}
                type="file"
              />

              <div className="relative flex size-[100px] items-center justify-center rounded-full bg-[#CAD1F0]">
                {avatarPreviewUrl ? (
                  <img
                    src={avatarPreviewUrl}
                    alt=""
                    className="size-full rounded-full object-cover"
                  />
                ) : (
                  <img src={avatarIconSrc} alt="" className="h-[60px] w-[57px]" />
                )}
                <button
                  type="button"
                  disabled={avatarUploading}
                  className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full border-2 border-white bg-[#165DFF]"
                  onClick={() => {
                    if (avatarUploading) {
                      return
                    }
                    avatarInputRef.current?.click()
                  }}
                  aria-label="修改头像"
                >
                  <img
                    src={avatarCameraIconSrc}
                    alt=""
                    className="size-[21px]"
                  />
                </button>
              </div>

              {/* <Button
                type="button"
                variant="outline"
                className="h-auto w-[130px] rounded-[52px] border border-[#3388FF] bg-white px-4 py-2 shadow-[0px_2px_12px_0px_rgba(27,77,187,0.16)] hover:bg-white"
              >
                <span className="bg-[linear-gradient(90deg,#3388FF_0%,#B168FF_100%)] bg-clip-text text-[14px] font-medium leading-[1] text-transparent">
                  AI生成头像
                </span>
              </Button> */}
              <input readOnly type="hidden" value={avatarFileId} />
            </div>

            <div className="mt-4 flex flex-col gap-4">
              <div className="space-y-2">
                <RequiredFieldLabel label="智能体名称" />
                <div className="relative">
                  <Input
                    placeholder={INITIAL_AGENT_NAME}
                    value={agentName}
                    onChange={(event) => setAgentName(event.target.value)}
                    maxLength={AGENT_NAME_MAX_LENGTH}
                    className="h-9 rounded-[4px] border-[0.5px] border-b1 bg-background pr-14 text-[14px] leading-[1] text-text-primary shadow-none focus-visible:ring-0"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[14px] leading-[1] text-text-regular">
                    {agentName.length}/{AGENT_NAME_MAX_LENGTH}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <RequiredFieldLabel label="智能体描述" />
                <div className="rounded-[4px] border-[0.5px] border-b1 bg-background p-3">
                  <Textarea
                    placeholder={INITIAL_AGENT_DESCRIPTION}
                    value={agentDescription}
                    onChange={(event) => setAgentDescription(event.target.value)}
                    maxLength={AGENT_DESCRIPTION_MAX_LENGTH}
                    className="min-h-[240px] resize-none border-0 p-0 text-[14px] leading-[1.45] shadow-none focus-visible:ring-0"
                  />
                  <div className="mt-2 text-right text-[12px] leading-none text-text-regular">
                    {agentDescription.length}/{AGENT_DESCRIPTION_MAX_LENGTH}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[14px] font-medium leading-[1]">
                  引导问题
                </div>
                <div className="space-y-2">
                  {guideQuestions.map((question, index) => (
                    <div
                      key={`guide-question-${index}`}
                      className="flex items-center gap-4 relative"
                    >
                      <Input
                        placeholder={"请输入引导问题" + (index + 1)}
                        value={question}
                        onChange={(event) => {
                          setGuideQuestions((prev) =>
                            prev.map((item, itemIndex) =>
                              itemIndex === index ? event.target.value : item
                            )
                          )
                        }}
                        className="h-9 rounded-[4px] border-[0.5px] border-b1 bg-background py-2 pr-9 text-[14px] leading-[1] shadow-none focus-visible:ring-0"
                      />
                      <button
                        type="button"
                        className="absolute top-[50%] right-[8px] translate-y-[-50%] flex size-5 items-center justify-center"
                        onClick={() => handleRemoveGuideQuestion(index)}
                        aria-label={`删除问题${index + 1}`}
                      >
                        <SvgIcon name="remove-circle" className="text-text-hint" size={20} />
                        {/* <img src={removeIconSrc} alt="" className="size-5" /> */}
                      </button>
                    </div>
                  ))}
                  {guideQuestions.length < 3 && (
                    <div
                      className=""
                      onClick={() => {
                        if (guideQuestions.length >= 3) return
                        setGuideQuestions((prev) => [...prev, ""])
                      }}
                    >
                      <PlusCircle className="text-text-hint" size={20} />
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium leading-[1]">
                    开场白
                  </span>
                  {/*   onClick={() => setOpeningEnabled((value) => !value)} */}
                  <Switch checked={openingEnabled} onCheckedChange={(val: boolean) => setOpeningEnabled(val)}></Switch>
                </div>

                <div className={
                  cn("rounded-[4px] border-[0.5px] border-b1 bg-background  p-3",
                    openingEnabled ? "block" : "hidden"
                  )
                }>
                  <Textarea
                    placeholder={INITIAL_OPENING_REMARK}
                    value={openingRemark}
                    onChange={(event) => setOpeningRemark(event.target.value)}
                    disabled={!openingEnabled}
                    className="min-h-[72px] resize-none border-0 p-0 text-sm leading-[1.45] shadow-none focus-visible:ring-0 disabled:opacity-100"
                  />
                </div>
              </div>
            </div>

            <Button
              disabled={submitting || !agentName || !agentDescription}
              type="button"
              className="mt-4 h-12 w-full rounded-[60px] text-base font-semibold "
              onClick={handlePublish}
            >
              <Loading loading={submitting} />
              {submitting ? '发布中...' : '发布'}

            </Button>
          </div>
        </div>
      </div>

      <PublishDrawer
        open={publishDrawerOpen}
        privacy={publishPrivacy}
        submitting={submitting}
        onOpenChange={setPublishDrawerOpen}
        onPrivacyChange={setPublishPrivacy}
        onConfirm={() => {
          void handleConfirmPublish()
        }}
      />
    </div>
  )
}
