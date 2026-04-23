import Tag from ".."
export default function TagExample () {
    return <div className="flex items-center gap-4 ml-1 my-2">
        <Tag type='success' closable>成功</Tag>
        <Tag type='danger'>失败</Tag>
        <Tag type='warning'>警告</Tag>
        <Tag type='primary'>主题色</Tag>
        <Tag type='info'>信息色</Tag>
    </div>
}
