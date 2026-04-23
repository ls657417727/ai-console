import { Button } from '@/components/ui/button'
import { Copy, DownloadIcon, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent } from 'react'

import { Separator } from '@/components/common/Separator'
import { copyText, formatDate } from '@/lib/utils'
import { useTranslation } from 'react-i18next'

type LoadableLib = 'mermaid' | 'echarts'

const libPromises = new Map<LoadableLib, Promise<any>>()

const getLibSrc = (lib: LoadableLib) => {
  const base = `${import.meta.env.BASE_URL}vditor/dist/js`
  if (lib === 'mermaid') return `${base}/mermaid/mermaid.min.js`
  return `${base}/echarts/echarts.min.js`
}

// Dynamically load mermaid/echarts from local static assets (vditor bundle).
export const loadScript = async (lib: LoadableLib) => {
  const existing = (window as any)[lib]
  if (existing) return existing

  const pending = libPromises.get(lib)
  if (pending) return pending

  const src = getLibSrc(lib)
  const script = document.createElement('script')
  script.src = src
  script.type = 'module'
  script.setAttribute('data-atai-lib', lib)

  const promise = new Promise<any>((resolve, reject) => {
    script.onload = () => {
      const timer = window.setInterval(() => {
        const loaded = (window as any)[lib]
        if (loaded) {
          window.clearInterval(timer)
          resolve(loaded)
        }
      }, 100)
    }
    script.onerror = () => reject(new Error(`Failed to load ${lib} from ${src}`))
  })

  libPromises.set(lib, promise)
  document.head.appendChild(script)
  return promise
}

export default function MermaidBlock({ children }: { children: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const mermaidRef = useRef<any>(null)

  const [mode, setMode] = useState<'chart' | 'code'>('chart')

  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [copySuccess, setCopySuccess] = useState(false)
  const { t } = useTranslation()
  useEffect(() => {
    loadScript('mermaid').then((mermaid) => {
      mermaid.initialize({ startOnLoad: false, theme: 'default' })
      mermaidRef.current = mermaid
      if (ref.current) {
        ref.current.innerHTML = children
        mermaidRef.current.run({ nodes: [ref.current] })
      }
    })
  }, [children])

  // Best-effort width alignment with message bubbles (chat) while keeping normal preview layouts intact.
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const parent =
      (el.closest('.atai-message') as HTMLElement | null) ||
      (el.closest('.atai-message') as HTMLElement | null)
    if (parent) {
      el.style.width = `${parent.clientWidth - 60}px`
    }
  }, [])

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.2, 3))
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.2, 0.5))

  const handleDownload = async () => {
    if (!ref.current) return

    const svgElement = ref.current.querySelector('svg')
    if (!svgElement) return

    try {
      const clonedSvg = svgElement.cloneNode(true) as SVGElement

      // Inline computed styles to avoid missing styles in exported image.
      const allElements = clonedSvg.querySelectorAll('*')
      allElements.forEach((el) => {
        const computedStyle = window.getComputedStyle(el as Element)
        const styleString = Array.from(computedStyle)
          .map((key) => `${key}:${computedStyle.getPropertyValue(key)}`)
          .join(';')
          ; (el as HTMLElement).setAttribute('style', styleString)
      })

      const bbox = svgElement.getBBox()
      const width = bbox.width || svgElement.clientWidth
      const height = bbox.height || svgElement.clientHeight

      clonedSvg.setAttribute('width', width.toString())
      clonedSvg.setAttribute('height', height.toString())

      const canvas = document.createElement('canvas')
      const scale = 2
      canvas.width = width * scale
      canvas.height = height * scale
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.scale(scale, scale)
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, width, height)

      const svgData = new XMLSerializer().serializeToString(clonedSvg)
      const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgData)}`

      const img = new Image()
      img.onload = () => {
        ctx.drawImage(img, 0, 0)
        canvas.toBlob((blob) => {
          if (!blob) return
          const titleDom = document.querySelector('#app-title') as HTMLElement | null
          const title = (titleDom?.innerText || document.title || 'mermaid-diagram').trim()

          const link = document.createElement('a')
          link.download = `${title}_${formatDate(new Date(), 'YYYYMMDD_HHmm')}.png`
          link.href = URL.createObjectURL(blob)
          link.click()
          URL.revokeObjectURL(link.href)
        })
      }
      img.src = svgDataUrl
    } catch (error) {
      console.error('Download failed:', error)
    }
  }

  const handleCopy = async () => {
    try {
      await copyText(children)
      setCopySuccess(true)
      setTimeout(() => setCopySuccess(false), 2000)
    } catch (error) {
      console.error('Copy failed:', error)
    }
  }

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    setIsDragging(true)
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y })
  }

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    })
  }

  const handleMouseUp = () => setIsDragging(false)
  const handleMouseLeave = () => setIsDragging(false)

  return (
    <div className="my-3 -ml-3.5" ref={containerRef}>
      <div className="shadow-sm rounded-lg bg-muted overflow-hidden">
        <div className="flex items-center justify-between p-2 relative z-10 bg-muted">
          <div className="flex gap-1 bg-background rounded-md">
            <Button
              onClick={() => setMode('chart')}
              variant={mode === 'chart' ? 'default' : 'ghost'}
              className="text-xs h-8"
            >
              {t('common.chart')}
            </Button>
            <Button
              onClick={() => setMode('code')}
              variant={mode === 'code' ? 'default' : 'ghost'}
              className="text-xs h-8"
            >
              {t('common.code')}
            </Button>
          </div>

          {mode === 'chart' && (
            <div className="flex items-center">
              <Button
                onClick={handleZoomOut}
                variant="ghost"
                size="icon"
                className="text-xs h-8"
                disabled={zoom <= 0.5}
              >
                <ZoomOut size={16} />
              </Button>
              <Button
                onClick={handleZoomIn}
                variant="ghost"
                size="icon"
                className="text-xs h-8"
                disabled={zoom >= 3}
              >
                <ZoomIn size={16} />
              </Button>
              <Separator orientation="vertical" className="h-4 mx-1" />
              <Button onClick={handleDownload} variant="ghost" className="text-xs h-8">
                <DownloadIcon size={16} />
                {t('uploadFile.download')}
              </Button>
            </div>
          )}

          {mode === 'code' && (
            <div className="flex items-center">
              <Button onClick={handleCopy} variant="ghost" className="text-xs h-8">
                <Copy size={16} />
                {copySuccess ? t('page.workspace.message.actions.hasCopy') : t('page.workspace.message.actions.copy')}
              </Button>
            </div>
          )}
        </div>

        <div>
          <div
            ref={ref}
            className={mode === 'chart' ? 'flex justify-center mermaid overflow-hidden' : 'hidden'}
            style={{
              transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)`,
              transformOrigin: 'center center',
              cursor: isDragging ? 'grabbing' : 'grab',
              transition: isDragging ? 'none' : 'transform 0.2s ease-out',
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
          />
          <div className={mode === 'code' ? 'block relative' : 'hidden'}>
            <pre className="p-4 overflow-x-auto text-sm leading-relaxed max-h-[500px] overflow-y-auto">
              <code className="text-foreground font-mono whitespace-pre-wrap break-words">
                {children}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
