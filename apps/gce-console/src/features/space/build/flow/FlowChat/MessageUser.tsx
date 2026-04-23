import { FlagIcon } from "@/components/bs-icons";
import { Button } from "@gce/ui";
import { locationContext } from "@/contexts/locationContext";
import { type ChatMessageType } from "./chat-type";
import { formatStrTime } from "@/lib/utils";
import { useContext } from "react";
import { useTranslation } from "react-i18next";
import { useMessageStore } from "./messageStore";

type MessageUserProps = {
  mark?: boolean
  useName?: string
  data: ChatMessageType
  onMarkClick?: () => void
}

const getMessageText = (data: ChatMessageType): string => {
  if (typeof data.message === 'string') return data.message
  if (typeof data.message.msg === 'string') return data.message.msg
  if (data.chatKey && typeof data.message[data.chatKey] === 'string') {
    return data.message[data.chatKey] as string
  }
  return ''
}

export default function MessageUser({ mark = false, useName = '', data, onMarkClick }: MessageUserProps) {
  const { t } = useTranslation('flow')

  const { appConfig } = useContext(locationContext)
  const running = useMessageStore(state => state.running)
  const messageText = getMessageText(data)

  const handleSearch = () => {
    if (!appConfig.dialogQuickSearch) return
    window.open(appConfig.dialogQuickSearch + encodeURIComponent(messageText))
  }

  const handleResend = (send: boolean) => {
    const myEvent = new CustomEvent('userResendMsgEvent', {
      detail: {
        send,
        message: messageText
      }
    });
    document.dispatchEvent(myEvent);
  }

  return <div className="flex justify-end w-full">
      <div className="w-fit group min-h-8 max-w-[90%]">
        <div className="flex justify-end items-center mb-2 gap-2">
          <div className={`text-right group-hover:opacity-100 opacity-0`}>
            <span className="text-sm text-text-hint">{formatStrTime(data.create_time ?? '', t('chat.timeFormat'))}</span>
          </div>
        {useName && <p className="text-sm text-text-regular">{useName}</p>}
        </div>
      <div className="rounded-2xl border border-primary/15 bg-primary/10 px-6 py-4">
        <div className="space-y-2 break-all whitespace-break-spaces text-sm text-foreground">
          {messageText && <div>{messageText}</div>}
        </div>
      </div>
      {/* 附加信息 */}
      {
        // 数组类型的 data通常是文件上传消息，不展示附加按钮
        mark ? <div className="flex justify-between mt-2">
          <span></span>
          <div className="flex cursor-pointer gap-2 self-end text-text-hint">
            {'question' === data.category && <Button className="h-6 text-xs group-hover:opacity-100 opacity-0" onClick={onMarkClick}>
              <FlagIcon className="size-3 cursor-pointer" />
              <span>{t('addSimilarQuestion')}</span>
            </Button>}
          </div>
        </div> : (!Array.isArray(data.message) && <div className="flex justify-between mt-2">
          <span></span>
          <div className="flex cursor-pointer gap-0.5 self-end text-text-hint">
            {/* {!running && <SquarePen className="size-6 p-1 hover:text-gray-500" onClick={() => handleResend(false)} />}
                        {!running && <RefreshCw className="size-6 p-1 hover:text-gray-500" onClick={() => handleResend(true)} />}
                        {appConfig.dialogQuickSearch && <Search className="size-6 p-1 hover:text-gray-500" onClick={handleSearch} />} */}
          </div>
        </div>)
      }
    </div>
  </div>
};
