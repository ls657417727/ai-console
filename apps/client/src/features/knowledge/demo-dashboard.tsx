import ChatContainer from '../agent-chat/chat/ChatContainer'

const mockDashboardFlowInfo = {
  id: 10001,
  name: '仪表盘预览',
  description: '知识库页面中的仪表盘 ChatContainer 预览',
  logo: '',
  data: {
    aiDataScene: 'dashboard',
  },
} as any

export default function Knowledge() {
  return (
    <div className='h-full overflow-hidden w-full'>
      <ChatContainer
        flowType={2}
        flowId={10001}
        assistantInfo={null}
        flowInfo={mockDashboardFlowInfo}
        flowChatData={null}
        assistantWsUrl=''
        flowWsUrl=''
        guideQuestions={[]}
        guideWord=''
      />
    </div>
  )
}
