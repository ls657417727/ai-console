import { Button } from '@/components/ui/button'
import { Copy } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { copyText } from '@/lib/utils'
import { loadScript } from './mermaid'
import { useTranslation } from 'react-i18next'

export default function ECharts({ option }: { option: string }) {
  const [mode, setMode] = useState<'chart' | 'code'>('chart')
  const [echartsLib, setEchartsLib] = useState<any>(null)

  const chartRef = useRef<any | null>(null)
  const domRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const {t} = useTranslation()
  useEffect(() => {
    loadScript('echarts')
      .then((echarts) => setEchartsLib(echarts))
      .catch((error) => {
        console.error('Failed to load ECharts library:', error)
      })
  }, [])

  useEffect(() => {
    if (!echartsLib) return

    if (chartRef.current) {
      chartRef.current.dispose()
      chartRef.current = null
    }

    if (domRef.current) {
      setTimeout(() => {
        if (!domRef.current || !echartsLib) return
        chartRef.current = echartsLib.init(domRef.current)
        const getOption = new Function(
          'myChart',
          'echarts',
          `return ${option.trim()}`
        ) as (myChart: any, echarts: any) => any

        try {
          chartRef.current.setOption(getOption(chartRef.current, echartsLib))
        } catch (e) {
          console.error('ECharts option error:', e)
        }
      }, 0)
    }

    return () => {
      if (chartRef.current) {
        chartRef.current.dispose()
        chartRef.current = null
      }
    }
  }, [option, echartsLib])

  useEffect(() => {
    if (mode !== 'chart' || !containerRef.current || !chartRef.current) return

    const resizeObserver = new ResizeObserver(() => {
      chartRef.current?.resize()
    })

    resizeObserver.observe(containerRef.current)

    const handleResize = () => chartRef.current?.resize()
    window.addEventListener('resize', handleResize)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', handleResize)
    }
  }, [mode])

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

  const codeStr = useMemo(() => {
    try {
      return JSON.stringify(JSON.parse(option), null, 2)
    } catch {
      return option
    }
  }, [option])

  const [copySuccess, setCopySuccess] = useState(false)
  const handleCopy = async () => {
    try {
      await copyText(option)
      setCopySuccess(true)
      setTimeout(() => setCopySuccess(false), 2000)
    } catch (error) {
      console.error('Copy failed:', error)
    }
  }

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
          {!echartsLib && mode === 'chart' && (
            <div className="flex items-center justify-center h-[400px] text-muted-foreground">
              loading...
            </div>
          )}
          <div
            ref={domRef}
            style={{ height: 400 }}
            className={mode === 'chart' && echartsLib ? 'block' : 'hidden'}
          />
          <div className={mode === 'code' ? 'block relative' : 'hidden'}>
            <pre className="p-4 overflow-x-auto text-sm leading-relaxed max-h-[500px] overflow-y-auto mt-0 bg-transparent">
              <code className="text-slate-500 font-mono whitespace-pre-wrap break-words">
                {codeStr}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}

