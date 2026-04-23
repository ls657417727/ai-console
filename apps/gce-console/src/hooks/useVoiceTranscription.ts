import { useCallback, useEffect, useRef, useState } from 'react'
import { assistantSpeechToText } from '../features/space/build/assistant/assistant-chat-media'

export type VoiceTranscriptionErrorCode =
  | 'unsupported'
  | 'permission'
  | 'record_failed'
  | 'asr_failed'

type UseVoiceTranscriptionParams = {
  enabled: boolean
  disabled: boolean
  onText: (text: string) => void
  onError: (code: VoiceTranscriptionErrorCode) => void
  transcribe?: (audioBlob: Blob) => Promise<string>
}

const pickSupportedMimeType = (): string => {
  if (
    typeof MediaRecorder === 'undefined' ||
    typeof MediaRecorder.isTypeSupported !== 'function'
  )
    return ''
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

export const useVoiceTranscription = ({
  enabled,
  disabled,
  onText,
  onError,
  transcribe = assistantSpeechToText,
}: UseVoiceTranscriptionParams) => {
  const [recording, setRecording] = useState(false)
  const [voiceProcessing, setVoiceProcessing] = useState(false)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const mediaChunksRef = useRef<Blob[]>([])

  const releaseMediaStream = useCallback(() => {
    if (!mediaStreamRef.current) return
    mediaStreamRef.current.getTracks().forEach((track) => track.stop())
    mediaStreamRef.current = null
  }, [])

  useEffect(() => {
    if (!disabled || !recording) return
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop()
      return
    }
    releaseMediaStream()
    setRecording(false)
  }, [disabled, recording, releaseMediaStream])

  useEffect(() => {
    return () => {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop()
      }
      releaseMediaStream()
    }
  }, [releaseMediaStream])

  const handleVoiceButtonClick = useCallback(async () => {
    if (!enabled || disabled || voiceProcessing) return
    if (recording) {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop()
      }
      return
    }
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      onError('unsupported')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = pickSupportedMimeType()
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)

      mediaStreamRef.current = stream
      mediaRecorderRef.current = recorder
      mediaChunksRef.current = []

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          mediaChunksRef.current.push(event.data)
        }
      }
      recorder.onerror = () => {
        setRecording(false)
        setVoiceProcessing(false)
        releaseMediaStream()
        onError('record_failed')
      }
      recorder.onstop = async () => {
        setRecording(false)
        const audioBlob = new Blob(mediaChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        })
        mediaChunksRef.current = []
        releaseMediaStream()
        if (!audioBlob.size) return
        try {
          setVoiceProcessing(true)
          const text = await transcribe(audioBlob)
          if (text.trim()) {
            onText(text)
          }
        } catch {
          onError('asr_failed')
        } finally {
          setVoiceProcessing(false)
        }
      }

      recorder.start()
      setRecording(true)
    } catch {
      onError('permission')
    }
  }, [
    disabled,
    enabled,
    onError,
    onText,
    recording,
    releaseMediaStream,
    transcribe,
    voiceProcessing,
  ])

  return {
    recording,
    voiceProcessing,
    handleVoiceButtonClick,
  }
}
