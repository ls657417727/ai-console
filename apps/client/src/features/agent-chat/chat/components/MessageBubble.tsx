import { MESSAGE_BUBBLE_CLASS_ENUM } from './enums'
import type { MessageBubbleProps } from './type'

/**
 * MessageBubble: 根据角色渲染消息容器样式。
 */
export default function MessageBubble({
  role,
  category,
  children,
}: MessageBubbleProps) {
  const className =
    role === 'user'
      ? MESSAGE_BUBBLE_CLASS_ENUM.user
      : role === 'system'
        ? MESSAGE_BUBBLE_CLASS_ENUM.system
        : MESSAGE_BUBBLE_CLASS_ENUM.assistant

  return (
    <div className={className} data-category={category}>
      {children}
    </div>
  )
}
