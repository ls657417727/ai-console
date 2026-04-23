import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

export type MediaPreviewState = {
  id:string
  url: string
  isVideo: boolean
  name: string
}

type MediaPreviewModalProps = {
  preview: MediaPreviewState | null
  onClose: () => void
}

// MediaPreviewModal: 负责渲染 Media Preview Modal 相关界面与交互。
export default function MediaPreviewModal({
  preview,
  onClose,
}: MediaPreviewModalProps) {
  useEffect(() => {
    if (!preview) return
    // onKeyDown: 处理 on Key Down 相关业务逻辑。
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, preview])

  if (!preview) return null
  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      className='fixed inset-0 z-[100] flex items-center justify-center overflow-auto bg-black/35 p-4'
      onClick={onClose}
    >
      <button
        type='button'
        className='fixed right-4 top-4 z-[101] rounded-md bg-black/40 p-1 text-white transition hover:bg-black/60'
        onClick={onClose}
        aria-label='Close preview'
      >
        <X className='size-4' />
      </button>
      <div
        className='inline-flex max-h-[calc(100vh-2rem)] max-w-[calc(100vw-2rem)]'
        onClick={(event) => event.stopPropagation()}
      >
        {preview.isVideo ? (
          <video
            src={preview.url}
            controls
            autoPlay
            className='max-h-[calc(100vh-2rem)] max-w-[calc(100vw-2rem)] object-contain'
          />
        ) : (
          <img
            src={preview.url}
            alt={preview.name}
            className='max-h-[calc(100vh-2rem)] max-w-[calc(100vw-2rem)] object-contain'
          />
        )}
      </div>
    </div>,
    document.body
  )
}
