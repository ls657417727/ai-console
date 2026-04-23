import React from 'react'
import MarkdownRender from '@/components/markdown/markdown-render'

type MessageMarkDownImageParam = {
    originSrc: string
    file_name: string
    knowledge_id: number
    space_id: number
}

type MessageMarkDownProps = {
    message: string
    imageParamMap?: Record<string, MessageMarkDownImageParam>
    resolveImage?: (
        params: MessageMarkDownImageParam
    ) => Promise<string | undefined>
}

const MessageMarkDown = React.memo(function MessageMarkDown({
    message,
    imageParamMap,
    resolveImage,
}: MessageMarkDownProps) {
    return (
        <MarkdownRender
            content={message}
            imageParamMap={imageParamMap}
            resolveImage={resolveImage}
        />
    )
})

export default MessageMarkDown
