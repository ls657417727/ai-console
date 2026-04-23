import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import Separator from "@/components/message/separator";
import InputForm from "./InputForm";
import MessageBs from "./MessageBs";
import MessageBsChoose from "./MessageBsChoose";
import MessageNodeRun from "./MessageNodeRun";
import { useMessageStore } from "./messageStore";
import GuideQuestions from "./GuideQuestions";
import MessageUser from "./MessageUser";
import { type ChatMessageType } from "./chat-type";

type QaPair = {
  q: string
  a: string
}

type ChatMessagesProps = {
  debug?: boolean
  mark?: boolean
  logo?: ReactNode | null
  useName?: string
  guideWord?: string
  loadMore?: () => void
  onMarkClick?: (type: 'question' | 'answer', id: string | number | null | undefined, qa?: QaPair) => void
  version?: string
}

const getMessageText = (item: ChatMessageType): string => {
  if (typeof item.message === 'string') return item.message
  if (typeof item.message.msg === 'string') return item.message.msg
  if (item.chatKey && typeof item.message[item.chatKey] === 'string') {
    return item.message[item.chatKey] as string
  }
  return ''
}

export default function ChatMessages({
  debug,
  mark = false,
  logo,
  useName,
  guideWord,
  loadMore = () => { },
  onMarkClick,
  version,
}: ChatMessagesProps) {
  const { t } = useTranslation('flow')
  const { chatId, messages, inputForm, guideQuestions } = useMessageStore()

  // 自动滚动
  const messagesRef = useRef<HTMLDivElement | null>(null)
  const scrollLockRef = useRef(false)
  useEffect(() => {
    scrollLockRef.current = false
    queryLockRef.current = false
  }, [chatId])
  const lastScrollTimeRef = useRef(0); // 记录上次执行的时间戳
  useEffect(() => {
    if (scrollLockRef.current) return;
    if (!messagesRef.current) return;

    const now = Date.now();
    const throttleTime = 1200; // 1秒

    // 如果距离上次执行的时间小于 throttleTime，则直接返回
    if (now - lastScrollTimeRef.current < throttleTime) {
      return;
    }

    // 执行滚动操作
    messagesRef.current.scrollTop = messagesRef.current.scrollHeight;

    // 更新上次执行的时间戳
    lastScrollTimeRef.current = now;
  }, [messages]);

  // 消息滚动加载
  const queryLockRef = useRef(false)
  useEffect(() => {
    function handleScroll() {
      if (!messagesRef.current) return
      if (queryLockRef.current) return
      const { scrollTop, clientHeight, scrollHeight } = messagesRef.current
      // 距离底部 600px内，开启自动滚动
      scrollLockRef.current = (scrollHeight - scrollTop - clientHeight) > 400

      if (messagesRef.current.scrollTop <= 90) {
        queryLockRef.current = true
        loadMore()
        // TODO 翻页定位
        // 临时处理防抖
        setTimeout(() => {
          queryLockRef.current = false
        }, 1000);
      }
    }

    const messageNode = messagesRef.current
    messageNode?.addEventListener('scroll', handleScroll);
    return () => messageNode?.removeEventListener('scroll', handleScroll)
  }, [messages, chatId, loadMore]);

  // const messagesList = [...hisMessages, ...messages]
  const messagesList = [...messages]
  console.log('ui messages :>> ', messagesList);

  const handleClickGuideWord = (text: string) => {
    const event = new CustomEvent('userResendMsgEvent', {
      detail: { send: true, message: text },
    })
    document.dispatchEvent(event)
  }

  // 成对的qa msg
  const findQa = (msgs: ChatMessageType[], index: number): QaPair | undefined => {
    const item = msgs[index]
    if (['stream_msg', 'answer', 'output_msg'].includes(item.category)) {
      const a = getMessageText(item)
      let q = ''
      while (index > -1) {
        const qItem = msgs[--index]
        if (['question', 'input'].includes(qItem?.category)) {
          q = getMessageText(qItem)
          break
        }
      }
      return { q, a }
    } else if (['question', 'input'].includes(item?.category)) {
      const q = getMessageText(item)
      let a = ''
      while (msgs[++index]) {
        const aItem = msgs[index]
        if (['stream_msg', 'answer', 'output_msg'].includes(aItem.category)) {
          a = getMessageText(aItem)
          break
        }
      }
      return { q, a }
    }
  }

  const lastGuideWordIndex = useMemo(() => {
    let index = -1
    messagesList.forEach((msg, idx) => {
      if (msg.category === 'guide_word') {
        index = idx
      }
    })
    return index
  }, [messagesList])

  const renderedMessages = messagesList.flatMap((msg, index) => {
    const nodes: ReactNode[] = []
    // output节点特殊msg
    switch (msg.category) {
      case 'input':
        break
      case 'question':
        nodes.push(
          <MessageUser
            mark={mark}
            key={msg.message_id}
            useName={useName}
            data={msg}
            onMarkClick={() => { onMarkClick?.('question', msg.id, findQa(messagesList, index)) }}
          />
        )
        break
      case 'guide_word':
      case 'output_msg':
      case 'stream_msg':
      case "answer":
        nodes.push(
          <MessageBs
            debug={debug}
            mark={mark}
            logo={logo}
            version={version}
            key={msg.message_id}
            data={msg}
            onUnlike={() => { }}
            onSource={() => { }}
            onMarkClick={() => onMarkClick?.('answer', msg.message_id, findQa(messagesList, index))}
          />
        )
        break
      case 'separator': {
        const text = typeof msg.message === 'string' ? msg.message : t('chat.roundOver')
        nodes.push(<Separator key={msg.message_id} text={text} />)
        break
      }
      case 'output_with_choose_msg':
        nodes.push(<MessageBsChoose key={msg.message_id} data={msg} logo={logo} />)
        break
      case 'output_with_input_msg':
        nodes.push(<MessageBsChoose type='input' key={msg.message_id} data={msg} logo={logo} />)
        break
      case 'node_run':
        nodes.push(<MessageNodeRun key={msg.message_id} data={msg} />)
        break
      default:
        nodes.push(<div className="text-sm mt-2 border rounded-sm p-2" key={msg.message_id}>Unknown message type</div>)
    }

    if (index === lastGuideWordIndex) {
      nodes.push(
        <GuideQuestions
          key="guide-questions-inline"
          questions={guideQuestions}
          onClick={handleClickGuideWord}
        />
      )
    }
    return nodes
  })

  return <div id="message-panne" ref={messagesRef} className="h-full overflow-y-auto scrollbar-hide pt-12 pb-60 px-4">
    {lastGuideWordIndex === -1 && (
      <GuideQuestions
        key="guide-questions-inline-top"
        questions={guideQuestions}
        onClick={handleClickGuideWord}
      />
    )}
    {renderedMessages}
    {inputForm && <InputForm data={inputForm} />}
  </div>
};
