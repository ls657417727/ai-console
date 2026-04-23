import React, {
  useEffect,
  useMemo,
  useState,
  type HTMLAttributes,
  type ImgHTMLAttributes,
} from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeMathjax from 'rehype-mathjax'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { cn } from '@/lib/utils'
import { CodeBlock } from './code-block'
import ECharts from './echarts'
import MermaidBlock from './mermaid'

type MarkdownImageParam = {
  originSrc: string
  file_name: string
  knowledge_id: number
  space_id: number
}

type MarkdownImageParamMap = Record<string, MarkdownImageParam>

type MarkdownRenderProps = {
  content: string
  className?: string
  imageParamMap?: MarkdownImageParamMap
  resolveImage?: (params: MarkdownImageParam) => Promise<string | undefined>
}

const getImageParamBySrc = (
  src: string,
  imageParamMap?: MarkdownImageParamMap
) => {
  if (!imageParamMap) return undefined
  const source = src.trim()
  if (!source) return undefined

  const candidates = new Set<string>([source])
  if (source.startsWith('/')) {
    candidates.add(source.slice(1))
  } else {
    candidates.add(`/${source}`)
  }

  try {
    const decoded = decodeURIComponent(source)
    if (decoded) {
      candidates.add(decoded)
      if (decoded.startsWith('/')) {
        candidates.add(decoded.slice(1))
      } else {
        candidates.add(`/${decoded}`)
      }
    }
  } catch {
    // ignore decode failures
  }

  for (const candidate of candidates) {
    if (imageParamMap[candidate]) return imageParamMap[candidate]
  }
  return undefined
}

const MarkdownImage = React.memo(function MarkdownImage({
  src = '',
  alt = '',
  imageParamMap,
  resolveImage,
  ...imgProps
}: ImgHTMLAttributes<HTMLImageElement> & {
  imageParamMap?: MarkdownImageParamMap
  resolveImage?: (params: MarkdownImageParam) => Promise<string | undefined>
}) {
  const [resolvedSrc, setResolvedSrc] = useState<string>()

  useEffect(() => {
    let canceled = false
    setResolvedSrc(undefined)

    if (!src || !resolveImage || !imageParamMap) return undefined

    const imageParam = getImageParamBySrc(src, imageParamMap)
    if (!imageParam) return undefined

    resolveImage(imageParam)
      .then((url) => {
        if (!canceled && url) {
          setResolvedSrc(url)
        }
      })
      .catch(() => {
        if (!canceled) {
          setResolvedSrc(undefined)
        }
      })

    return () => {
      canceled = true
    }
  }, [src, imageParamMap, resolveImage])

  return <img src={resolvedSrc || src} alt={alt} loading='lazy' {...imgProps} />
})

const MarkdownRender = React.memo(function MarkdownRender({
  content,
  className,
  imageParamMap,
  resolveImage,
}: MarkdownRenderProps) {
  const filterMermaidBlocks = (input: string): string => {
    const closedMermaidPattern = /```mermaid[\s\S]*?```/g
    const openMermaidPattern = /```mermaid[\s\S]*$/g

    if (!closedMermaidPattern.test(input)) {
      input = input.replace(openMermaidPattern, '')
    }

    return input
  }

  const processedContent = useMemo(() => {
    return filterMermaidBlocks(content)
      .replaceAll(/(\n\s{4,})/g, '\n   ')
      .replace(/(?<![\n\|])\n(?!\n)/g, '\n\n')
      .replaceAll('(atai/', '(/atai/')
      .replace(/\\[\[\]]/g, '$$')
  }, [content])

  return (
    <div
      className={cn(
        'bs-mkdown block max-w-full min-w-0 text-sm break-words',
        '[&_p]:max-w-full [&_p]:whitespace-pre-wrap',
        '[&_pre]:max-w-full [&_pre]:overflow-x-hidden [&_pre]:break-words [&_pre]:whitespace-pre-wrap',
        '[&_code]:break-words',
        className
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeMathjax]}
        components={{
          a: ({ href, children }) => (
            <a
              href={href}
              target='_blank'
              rel='noreferrer'
              className='text-primary hover:text-primary/80 underline'
            >
              {children}
            </a>
          ),
          code: ({
            inline,
            className: codeClassName,
            children,
            ...props
          }: HTMLAttributes<HTMLElement> & { inline?: boolean }) => {
            const match = /language-([^\s]+)/.exec(codeClassName ?? '')
            const lang = match?.[1]
            const codeContent = String(children).replace(/\n$/, '')

            if (inline) {
              return (
                <code className={codeClassName} {...props}>
                  {codeContent}
                </code>
              )
            }

            if (lang === 'echarts') return <ECharts option={codeContent} />
            if (lang === 'mermaid')
              return <MermaidBlock>{codeContent.trim()}</MermaidBlock>

            return <CodeBlock language={lang} value={codeContent} />
          },
          img: ({
            node: _node,
            src = '',
            alt = '',
            ...imgProps
          }: ImgHTMLAttributes<HTMLImageElement> & { node?: unknown }) => (
            <MarkdownImage
              src={String(src || '')}
              alt={String(alt || '')}
              imageParamMap={imageParamMap}
              resolveImage={resolveImage}
              {...imgProps}
            />
          ),
          table: ({ children }) => (
            <div className="max-w-full overflow-x-auto">
              <table className="max-w-full [table-layout:fixed]">
                {children}
              </table>
            </div>
          ),
        }}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  )
})

export default MarkdownRender
