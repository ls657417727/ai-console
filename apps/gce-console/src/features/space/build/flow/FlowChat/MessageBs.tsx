import MessageButtons from "@/components/message/message-buttons";
import SourceEntry from "@/components/message/source-entry";
import { ToastIcon } from "@/components/bs-icons";
import { ChatChartCard } from "@/components/chat-chart";
import { type ChatMessageType } from "./chat-type";
import { formatStrTime, cn, copyText } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import ChatFile from "./ChatFileFile";
import MessageMarkDown from "./MessageMarkDown";
import { useMessageStore } from "./messageStore";
import { LoadIcon, LoadingIcon } from "@/components/bs-icons/loading";
import { CheckCircleIcon } from "@phosphor-icons/react";

// 颜色列表
const colorList = [
  "#111",
  "#FF5733",
  "#3498DB",
  "#27AE60",
  "#E74C3C",
  "#9B59B6",
  "#F1C40F",
  "#34495E",
  "#16A085",
  "#E67E22",
  "#95A5A6"
]

const ReasoningLog = ({ loading, msg = '' }: { loading: boolean; msg?: string }) => {
  const [open, setOpen] = useState(true)
  const { t } = useTranslation('flow')
  // console.log('msg :>> ', msg);

  if (!msg) return null

  return <div className="py-1">
    <div className="rounded-sm border">
      <div className="flex justify-between items-center px-4 py-2 cursor-pointer" onClick={() => setOpen(!open)}>
        {loading ? <div className="flex items-center font-bold gap-2 text-sm">
          <LoadIcon className="text-primary duration-300" />
          <span>{t('chat.reasoning')}</span>
        </div>
          : <div className="flex items-center font-bold gap-2 text-sm">
            <CheckCircleIcon size={18} color="#2b8604" weight="duotone" />
            <span>{t('chat.reasoned')}</span>
          </div>
        }
        <ChevronDown className={open ? 'rotate-180' : undefined} />
      </div>
      <div className={cn('overflow-hidden bg-layout px-4 py-2 text-sm', open ? 'h-auto' : 'h-0 p-0')}>
        {msg.split('\n').map((line, index) => (
          <p className="text-md mb-1 text-muted-foreground" key={index}>{line}</p>
        ))}
      </div>
    </div>
  </div>
}


export default function MessageBs({
  debug,
  mark = false,
  logo,
  data,
  onUnlike = () => { },
  onSource,
  version,
  onMarkClick,
}: {
  debug?: boolean;
  mark?: boolean;
  logo: ReactNode;
  data: ChatMessageType;
  onUnlike?: (id: number | string | null | undefined) => void;
  onSource?: (payload: { chatId: string; messageId: number | string | null; message: string }) => void;
  version?: string;
  onMarkClick?: () => void;
}) {
  const { t } = useTranslation('flow')
  const avatarColor = colorList[
    (data.sender?.split('').reduce((num, s) => num + s.charCodeAt(0), 0) || 0) % colorList.length
  ]
  const message = useMemo(() => {
    if (typeof data.message === 'string') return data.message
    return typeof data.message.msg === 'string' ? data.message.msg : ''
  }, [data.message])

  const messageRef = useRef<HTMLDivElement>(null)
  const handleCopyMessage = () => {
    // api data.id
    if (!messageRef.current) return
    copyText(messageRef.current)
  }
  const chatId = useMessageStore(state => state.chatId)
  const files = Array.isArray(data.files) ? data.files : []
  const hasChart = Boolean(data.chart)
  const receiverName =
    data.receiver && typeof data.receiver === 'object' && 'user_name' in data.receiver
      ? String(data.receiver.user_name ?? '')
      : ''
  const shouldHideMessageBubble = Boolean(data.reasoning_log && !message && !hasChart && !files.length)
  return <div className="atai-message flex w-full">
    <div className="w-fit group max-w-[90%]">
      <ReasoningLog loading={!data.end} msg={data.reasoning_log} />
      {!shouldHideMessageBubble && <>
        <div className="flex justify-between items-center mb-1">
          {data.sender ? <p className="text-xs text-text-regular">{data.sender}</p> : <p />}
          <div className={`text-right group-hover:opacity-100 opacity-0`}>
            <span className="text-sm text-text-hint">{formatStrTime(data.create_time ?? '', t('chat.timeFormat'))}</span>
          </div>
        </div>
        <div className="flex items-start gap-3">
          {logo && (
            <div className="mt-0.5 shrink-0 rounded-[16px] border border-border/60 bg-background-main-content p-2.5 shadow-[0_6px_18px_rgba(15,23,42,0.08)]">
              {logo}
            </div>
          )}
          <div className="min-h-8 max-w-full min-w-0 overflow-hidden rounded-2xl border border-border/60 bg-layout px-6 py-4">
            {message || files.length ? (
              <div ref={messageRef} className="max-w-full min-w-0 text-sm [overflow-wrap:anywhere]">
                {message && <MessageMarkDown message={message} />}
                {hasChart && <ChatChartCard chart={data.chart} />}
                {files.length > 0 && files.map((file, index) => (
                  <ChatFile
                    key={`${file.path ?? file.name ?? index}`}
                    fileName={file.name || ''}
                    filePath={file.path}
                  />
                ))}
                {/* @user */}
                {receiverName && <p className="text-sm text-primary">@ {receiverName}</p>}
                {/* 光标 */}
                {/* {data.message.toString() && !data.end && <div className="animate-cursor absolute w-2 h-5 ml-1 bg-gray-600" style={{ left: cursor.x, top: cursor.y }}></div>} */}
              </div>
            ) : (
              <div className="w-full">
                {hasChart
                  ? <ChatChartCard chart={data.chart} />
                  : !data.end && <LoadingIcon className="size-6 text-primary" />
                }
              </div>
            )}
          </div>
        </div>
      </>}
      {/* 附加信息 */}
      {
        data.end && <div className={cn("flex justify-between mt-2", logo ? "pl-[60px]" : "")}>
          <SourceEntry
            extra={data.extra || {}}
            end={data.end}
            source={data.source}
            className="pl-4"
            onSource={() => onSource?.({
              chatId,
              messageId: data.id ?? data.message_id ?? null,
              message,
            })}
          />
          {!debug && <MessageButtons
            id={data.id || data.message_id}
            data={data.liked}
            onUnlike={onUnlike}
            onCopy={handleCopyMessage}
          ></MessageButtons>}
        </div>
      }
    </div>
  </div>
};
