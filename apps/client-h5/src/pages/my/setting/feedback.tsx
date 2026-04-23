import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { mobileApiPortalFeedbackUploadPost } from '@/servers'
import { Plus, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/sonner'
import { Textarea } from '@/components/ui/textarea'

const MAX_OPINION_LENGTH = 200
const MAX_ATTACHMENTS = 4
const MAX_IMAGE_SIZE = 20 * 1024 * 1024
const MAX_VIDEO_SIZE = 100 * 1024 * 1024

type AttachmentItem = {
  id: string
  file: File
  isVideo: boolean
  previewUrl: string
}

function isImageFile(file: File) {
  return file.type.startsWith('image/')
}

function isVideoFile(file: File) {
  return file.type.startsWith('video/')
}

function buildFileId(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`
}

function createAttachment(file: File): AttachmentItem {
  return {
    id: buildFileId(file),
    file,
    isVideo: isVideoFile(file),
    previewUrl: URL.createObjectURL(file),
  }
}

function validateAttachment(file: File) {
  const image = isImageFile(file)
  const video = isVideoFile(file)

  if (!image && !video) {
    return '仅支持上传图片或视频文件'
  }

  if (image && file.size > MAX_IMAGE_SIZE) {
    return '图片大小不能超过20MB'
  }

  if (video && file.size > MAX_VIDEO_SIZE) {
    return '视频大小不能超过100MB'
  }

  return ''
}

export default function FeedbackPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const uploadInputRef = useRef<HTMLInputElement>(null)
  const previewUrlMapRef = useRef<Map<string, string>>(new Map())
  const [opinion, setOpinion] = useState('')
  const [attachments, setAttachments] = useState<AttachmentItem[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const opinionLength = opinion.length
  const canSubmit = opinion.trim().length > 0 && !isSubmitting

  useEffect(() => {
    return () => {
      previewUrlMapRef.current.forEach((url) => {
        URL.revokeObjectURL(url)
      })
      previewUrlMapRef.current.clear()
    }
  }, [])

  function openFilePicker() {
    uploadInputRef.current?.click()
  }

  function removeAttachment(id: string) {
    setAttachments((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target) {
        URL.revokeObjectURL(target.previewUrl)
        previewUrlMapRef.current.delete(target.id)
      }
      return prev.filter((item) => item.id !== id)
    })
  }

  function handleAttachmentSelect(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files || [])
    event.target.value = ''

    if (!selectedFiles.length) {
      return
    }

    if (attachments.length >= MAX_ATTACHMENTS) {
      toast.warning(
        t('my.feedback.maxFiles', { defaultValue: '最多上传4个附件' })
      )
      return
    }

    const remaining = MAX_ATTACHMENTS - attachments.length
    const validFiles: AttachmentItem[] = []

    selectedFiles.slice(0, remaining).forEach((file) => {
      const message = validateAttachment(file)

      if (message) {
        toast.error(message)
        return
      }

      const attachment = createAttachment(file)
      previewUrlMapRef.current.set(attachment.id, attachment.previewUrl)
      validFiles.push(attachment)
    })

    if (selectedFiles.length > remaining) {
      toast.warning(
        t('my.feedback.maxFiles', { defaultValue: '最多上传4个附件' })
      )
    }

    if (!validFiles.length) {
      return
    }

    setAttachments((prev) => [...prev, ...validFiles])
  }

  async function handleSubmit() {
    const trimmedOpinion = opinion.trim()
    if (!trimmedOpinion) {
      toast.error(
        t('my.feedback.required', { defaultValue: '请先填写反馈内容' })
      )
      return
    }

    setIsSubmitting(true)
    try {
      const payload: Parameters<typeof mobileApiPortalFeedbackUploadPost>[0] = {
        opinion: trimmedOpinion,
      }

      if (attachments.length > 0) {
        payload.files = attachments.map(
          (item) => item.file as unknown as string
        )
      }

      const { error } = await mobileApiPortalFeedbackUploadPost(payload, {
        hideToast: true,
      })

      if (error) {
        toast.error(
          t('my.feedback.submitFailed', {
            defaultValue: '提交失败，请稍后重试',
          })
        )
        return
      }

      toast.success(
        t('my.feedback.submitSuccess', {
          defaultValue: '提交成功，感谢您的反馈',
        })
      )
      navigate('/app/my/settings', { replace: true })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className='flex min-h-full flex-1 flex-col gap-4 px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]'>
      <div className=''>
        <p className='text-sm leading-7'>
          <span className='text-[#F53F3F]'>*</span>
          {t('my.feedback.label', { defaultValue: '反馈内容：' })}
        </p>
        <div className='relative rounded border border-[#E1E3EF] px-2 py-1.5 placeholder:text-[#6B7280] focus-visible:ring-0'>
          <Textarea
            className='padding-none w-full resize-none border-none text-sm shadow-none placeholder:text-[#6B7280] focus-visible:ring-0'
            style={{
              height: '170px',
              width: '100%',
              padding: 0,
              resize: 'none',
            }}
            maxLength={MAX_OPINION_LENGTH}
            onChange={(event) => setOpinion(event.target.value)}
            placeholder={t('my.feedback.placeholder', {
              defaultValue: '请描述你的想法或遇到的问题，我们将全力为您解答!',
            })}
            value={opinion}
          />
          <div className='text-muted-foreground text-right text-sm'>
            {opinionLength} / {MAX_OPINION_LENGTH}
          </div>
        </div>
      </div>

      <div className='space-y-2 text-sm'>
        <p className=''>
          {t('my.feedback.mediaTitle', { defaultValue: '上传图片或视频' })}
        </p>
        <p className='text-xs text-[#6B7280]'>
          {t('my.feedback.mediaTip', {
            defaultValue: '最多上传4个，图片不超过20M，视频不超过100M。',
          })}
        </p>

        <div className='flex flex-wrap gap-3'>
          {attachments.map((item) => (
            <div
              className='relative h-[100px] w-[100px] overflow-hidden rounded-lg border border-[#CDD4E4] bg-white'
              key={item.id}
            >
              {item.isVideo ? (
                <video
                  className='h-full w-full object-cover'
                  playsInline
                  preload='metadata'
                  src={item.previewUrl}
                />
              ) : (
                <img
                  alt={item.file.name}
                  className='h-full w-full object-cover'
                  src={item.previewUrl}
                />
              )}
              <button
                className='absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white'
                onClick={() => removeAttachment(item.id)}
                type='button'
              >
                <X className='h-3 w-3' />
              </button>
            </div>
          ))}

          {attachments.length < MAX_ATTACHMENTS ? (
            <button
              className='flex h-[100px] w-[100px] flex-col items-center justify-center gap-3 rounded-[7.5px] border border-dashed border-[#E1E3EF] bg-[#F6F8FA] transition active:scale-[0.99]'
              onClick={openFilePicker}
              type='button'
            >
              <Plus className='h-8 w-8' />
              <span className='text-xs'>
                {t('my.feedback.upload', { defaultValue: '上传照片' })}
              </span>
            </button>
          ) : null}
        </div>
      </div>
      <input
        accept='image/*,video/*'
        className='hidden'
        multiple
        onChange={handleAttachmentSelect}
        ref={uploadInputRef}
        type='file'
      />
      <div className='mt-4 grid grid-cols-2 gap-4'>
        <Button
          className='h-10 rounded border border-[#E1E3EF] bg-white text-sm font-medium shadow-none'
          onClick={() => navigate(-1)}
          type='button'
          variant='outline'
        >
          {t('common.cancel', { defaultValue: '取消' })}
        </Button>
        <Button
          className='h-10 rounded bg-[#165DFF] text-sm font-medium text-white hover:bg-[#165DFF]/90'
          disabled={!canSubmit}
          onClick={handleSubmit}
          type='button'
        >
          {isSubmitting
            ? t('common.submitting', { defaultValue: '提交中...' })
            : t('common.submit', { defaultValue: '提交' })}
        </Button>
      </div>
    </div>
  )
}
