import { useEffect, useRef, useState } from "react"
import { Loader2, Mic, Square } from "lucide-react"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import { transcribeHomeAudio } from "@/pages/home/services/home-chat-api"

type InputVoiceButtonProps = {
  disabled?: boolean
  onTranscript: (text: string) => void
  onTranscribingChange?: (value: boolean) => void
}

const MAX_RECORDING_MS = 60 * 1000

const pickMimeType = () => {
  if (typeof MediaRecorder === "undefined") return ""
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ]

  for (const item of candidates) {
    if (MediaRecorder.isTypeSupported(item)) return item
  }

  return ""
}

const getFileExtensionFromType = (_mimeType: string) => {
  return "mp3"
}

export default function InputVoiceButton({
  disabled = false,
  onTranscript,
  onTranscribingChange,
}: InputVoiceButtonProps) {
  const { toast } = useToast()
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<number | null>(null)
  const chunksRef = useRef<BlobPart[]>([])
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)

  const setTranscribing = (value: boolean) => {
    setIsTranscribing(value)
    onTranscribingChange?.(value)
  }

  const cleanup = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }

    recorderRef.current = null
  }

  const handleBlob = async (blob: Blob) => {
    if (!blob.size) {
      toast.error("语音内容为空")
      return
    }

    // 对齐 client：录音格式保持浏览器原样，上传时统一包装成 mp3 文件名
    const extension = getFileExtensionFromType(blob.type)
    const file = new File([blob], `voice-${Date.now()}.${extension}`, {
      type: blob.type || "audio/webm",
    })

    setTranscribing(true)
    const { text, error } = await transcribeHomeAudio(file)
    setTranscribing(false)

    if (error || !text?.trim()) {
      toast.error("语音转写失败，请重试")
      return
    }

    onTranscript(text.trim())
  }

  const stopRecording = () => {
    const recorder = recorderRef.current
    if (!recorder) return
    if (recorder.state !== "inactive") {
      recorder.stop()
    }
    setIsRecording(false)
  }

  const startRecording = async () => {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      toast.error("当前浏览器不支持语音输入")
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = pickMimeType()
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)

      streamRef.current = stream
      recorderRef.current = recorder
      chunksRef.current = []

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onerror = () => {
        setIsRecording(false)
        cleanup()
        toast.error("录音失败，请稍后重试")
      }

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        })
        cleanup()
        void handleBlob(blob)
      }

      recorder.start(200)
      timerRef.current = window.setTimeout(() => {
        stopRecording()
      }, MAX_RECORDING_MS)
      setIsRecording(true)
    } catch {
      cleanup()
      setIsRecording(false)
      toast.error("没有麦克风权限")
    }
  }

  useEffect(
    () => () => {
      const recorder = recorderRef.current
      if (recorder && recorder.state !== "inactive") {
        recorder.stop()
      } else {
        cleanup()
      }
    },
    []
  )

  return (
    <button
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-full border transition disabled:cursor-not-allowed disabled:opacity-50",
        isRecording
          ? "border-[#D0D5FF] bg-[#EEF1FF] text-[#5264FF]"
          : "border-border bg-background text-foreground"
      )}
      disabled={disabled || isTranscribing}
      onClick={() => {
        if (isRecording) {
          stopRecording()
          return
        }
        void startRecording()
      }}
      type="button"
    >
      {isTranscribing ? (
        <Loader2 className="size-4 animate-spin" />
      ) : isRecording ? (
        <Square className="size-3 fill-current" />
      ) : (
        <Mic className="size-4" />
      )}
    </button>
  )
}
