import React, { useMemo, type ComponentPropsWithoutRef, type HTMLAttributes } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeMathjax from 'rehype-mathjax'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { cn } from '@/lib/utils'


import { CodeBlock } from './code-block'
import ECharts from './echarts'
import { tryRenderReservedGptVis } from './gpt-vis-reserved'
import MermaidBlock from './mermaid'
import TableBlock from './table-block'

type MarkdownRenderProps = {
  content: string
  className?: string
}

type MarkdownErrorBoundaryProps = {
  children: React.ReactNode
  fallback: React.ReactNode
}

type MarkdownErrorBoundaryState = {
  hasError: boolean
}

class MarkdownErrorBoundary extends React.Component<
  MarkdownErrorBoundaryProps,
  MarkdownErrorBoundaryState
> {
  override state: MarkdownErrorBoundaryState = {
    hasError: false,
  }

  static getDerivedStateFromError() {
    return {
      hasError: true,
    }
  }

  override componentDidCatch(error: unknown) {
    console.error('Markdown render failed, falling back to plain text.', error)
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback
    }

    return this.props.children
  }
}

const MarkdownRender = React.memo(function MarkdownRender({ content, className }: MarkdownRenderProps) {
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
      .replace(/(\n\s{4,})/g, '\n   ')
      .replace(/([^\n|])\n(?!\n)/g, '$1\n\n')
      .replace(/\(atai\//g, '(/atai/')
      .replace(/\\[\[\]]/g, '$$')
  }, [content])

  const fallback = (
    <pre className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground">
      {processedContent}
    </pre>
  )

  return (
    <div className={cn('atai-mkdown block min-w-0 max-w-full break-all text-sm', className)}>
      <MarkdownErrorBoundary fallback={fallback} key={processedContent}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeMathjax]}
          components={{
            table: (props: ComponentPropsWithoutRef<'table'>) => (
              <TableBlock {...props} />
            ),
            a: ({ href, children }) => (
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="text-primary underline hover:text-primary/80"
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

              /**
               * 预留 gpt-vis 接入点。
               * 当前默认返回 null，不影响现有渲染逻辑。
               * 后续若接入 gpt-vis，优先在 `gpt-vis-reserved.tsx` 内扩展。
               */
              const reservedGptVisNode = tryRenderReservedGptVis({
                language: lang,
                content: codeContent,
              })
              if (reservedGptVisNode) return reservedGptVisNode

              if (lang === 'echarts') return <ECharts option={codeContent} />
              if (lang === 'mermaid') return <MermaidBlock>{codeContent.trim()}</MermaidBlock>
              return <CodeBlock language={lang} value={codeContent} />
            },
          }}
        >
          {processedContent}
        </ReactMarkdown>
      </MarkdownErrorBoundary>
    </div>
  )
})

export default MarkdownRender
