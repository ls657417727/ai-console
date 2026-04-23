import MarkdownRender from '@/components/markdown/markdown-render'
import type { MessageContentProps } from './type'

/**
 * MessageContent: 渲染消息正文，助手消息支持 Markdown。
 */
export default function MessageContent({ role, text }: MessageContentProps) {
  if (!text) return null

  if (role === 'user' || role === 'system') {
    return (
      <p className='whitespace-pre-wrap break-all text-base leading-7'>
        {text}
      </p>
    )
  }

  return (
    <div className='text-base leading-7 text-foreground'>
      <MarkdownRender content={text} />
    </div>
  )
}
