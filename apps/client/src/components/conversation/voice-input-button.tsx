import { useCallback, useEffect, useRef, useState } from 'react'
import { Spinner } from '@gce/ui'
import { Mic } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { transcribeWorkspaceAudio } from '@/features/workspace/api'
import SvgIcon from '@/components/common/svg-icon'
import TooltipComp from '@/components/common/tooltip'

type VoiceInputButtonProps = {
  disabled?: boolean
  onTranscript: (text: string) => void
  onTranscribingChange?: (value: boolean) => void
}

const VOICE_BAR_COUNT = 5
const MAX_RECORDING_MS = 60 * 1000

// pickSupportedMimeType: 解析并规范化 pick Supported Mime Type 数据。
const pickSupportedMimeType = () => {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ]
  for (const mimeType of candidates) {
    if (MediaRecorder.isTypeSupported(mimeType)) return mimeType
  }
  return ''
}

// getFileExtensionFromType: 读取并返回 get File Extension From Type 结果。
const getFileExtensionFromType = (mimeType: string) => {
  // if (!mimeType) return 'mp3'
  // if (mimeType.includes('ogg')) return 'ogg'
  // if (mimeType.includes('mp4')) return 'm4a'
  // if (mimeType.includes('mpeg')) return 'mp3'
  return 'mp3'
}

// VoiceInputButton: 负责渲染 Voice Input Button 相关界面与交互。
export default function VoiceInputButton({
  disabled = false,
  onTranscript,
  onTranscribingChange,
}: VoiceInputButtonProps) {
  const { t } = useTranslation()
  const { toast } = useToast()
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const autoStopTimerRef = useRef<number | null>(null)
  const chunksRef = useRef<BlobPart[]>([])
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [voiceBars, setVoiceBars] = useState([5, 8, 7, 9, 6])

  const setTranscribing = useCallback(
    (value: boolean) => {
      setIsTranscribing(value)
      onTranscribingChange?.(value)
    },
    [onTranscribingChange]
  )

  const cleanupMedia = useCallback(() => {
    const stream = streamRef.current
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    recorderRef.current = null
  }, [])

  const clearAutoStopTimer = useCallback(() => {
    if (autoStopTimerRef.current !== null) {
      window.clearTimeout(autoStopTimerRef.current)
      autoStopTimerRef.current = null
    }
  }, [])

  const handleAudioBlob = useCallback(
    async (blob: Blob) => {
      if (!blob.size) {
        toast.error(t('page.workspace.input.voiceTranscribeEmpty'))
        return
      }

      const extension = getFileExtensionFromType(blob.type)
      const file = new File([blob], `voice-${Date.now()}.${extension}`, {
        type: blob.type || 'audio/webm',
      })

      setTranscribing(true)
      const { text, error } = await transcribeWorkspaceAudio(file)
      setTranscribing(false)
      if (error) {
        // toast.error(error)
        return
      }
      if (!text?.trim()) {
        toast.error(t('page.workspace.input.voiceTranscribeEmpty'))
        return
      }
      onTranscript(text.trim())

    },
    [onTranscript, setTranscribing, t, toast]
  )

  const stopRecording = useCallback(() => {
    clearAutoStopTimer()
    const recorder = recorderRef.current
    if (!recorder) return
    if (recorder.state !== 'inactive') {
      recorder.stop()
    } else {
      cleanupMedia()
    }
    setIsRecording(false)
  }, [cleanupMedia, clearAutoStopTimer])

  const startRecording = useCallback(async () => {
    if (typeof window === 'undefined' || !window.MediaRecorder) {
      toast.error(t('page.workspace.input.voiceUnsupported'))
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error(t('page.workspace.input.voiceUnsupported'))
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []

      const mimeType = pickSupportedMimeType()
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)
      recorderRef.current = recorder

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onerror = () => {
        toast.error(t('page.workspace.input.voiceTranscribeFailed'))
      }

      recorder.onstop = () => {
        clearAutoStopTimer()
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        })
        chunksRef.current = []
        cleanupMedia()
        void handleAudioBlob(blob)
      }

      recorder.start(250)
      autoStopTimerRef.current = window.setTimeout(() => {
        const currentRecorder = recorderRef.current
        if (!currentRecorder || currentRecorder.state === 'inactive') return
        currentRecorder.stop()
        setIsRecording(false)
      }, MAX_RECORDING_MS)
      setIsRecording(true)
    } catch {
      toast.error(t('page.workspace.input.voicePermissionDenied'))
      clearAutoStopTimer()
      cleanupMedia()
      setIsRecording(false)
    }
  }, [cleanupMedia, clearAutoStopTimer, handleAudioBlob, t, toast])

  const toggleRecording = useCallback(() => {
    if (disabled || isTranscribing) return
    if (isRecording) {
      stopRecording()
      return
    }
    void startRecording()
  }, [disabled, isRecording, isTranscribing, startRecording, stopRecording])

  useEffect(() => {
    if (!isRecording) return
    const timer = window.setInterval(() => {
      setVoiceBars(() =>
        Array.from(
          { length: VOICE_BAR_COUNT },
          () => 4 + Math.floor(Math.random() * 7)
        )
      )
    }, 180)
    return () => window.clearInterval(timer)
  }, [isRecording])

  useEffect(
    () => () => {
      const recorder = recorderRef.current
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop()
      } else {
        clearAutoStopTimer()
        cleanupMedia()
      }
    },
    [cleanupMedia, clearAutoStopTimer]
  )

  const title = isTranscribing
    ? t('page.workspace.input.voiceTranscribing')
    : isRecording
      ? t('page.workspace.input.voiceStop')
      : t('page.workspace.input.voiceStart')

  return (
    <TooltipComp content={title}>
      <button
        type='button'
        className={cn(
          'inline-flex cursor-pointer items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-60',
          isRecording
          && 'bg-[#EDEFFC] text-[#1F2329] ring-1 ring-[#D9DCE3] px-3 py-2'
        )}
        title={title}
        onClick={toggleRecording}
        disabled={disabled || isTranscribing}
      >
        {isTranscribing ? (
          <Spinner className='size-4' />
        ) : isRecording ? (
          <span className='flex gap-2 items-center'>
            <span className='text-[#5252FF]'>{/* title || */ t('common.recording')}</span>
            <span className='flex  h-4 items-end gap-[2px]'>

              {voiceBars.map((height, index) => (
                <span
                  key={index}
                  className='w-[2px] rounded-full bg-current text-[#5252FF] transition-all duration-150 ease-in-out'
                  style={{ height: `${height}px` }}
                />
              ))}
            </span>
          </span>
        ) : (
          // <Mic className='size-4' />
          <SvgIcon name='mic' className='text-text-regular size-5 hover:text-primary'></SvgIcon>
        )}
      </button>
    </TooltipComp>

  )
}
