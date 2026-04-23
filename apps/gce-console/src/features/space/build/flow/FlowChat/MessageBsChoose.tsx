import { WordIcon } from "@/components/bs-icons";
import { Button, Textarea } from "@gce/ui";
import { ChatChartCard } from "@/components/chat-chart";
import { type ChatMessageFile, type ChatMessagePayload, type ChatMessageType } from "./chat-type";
import { checkSassUrl, downloadFile } from "@/lib/utils";
import { CheckCircle } from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import MessageMarkDown from "./MessageMarkDown";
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

export default function MessageBsChoose({
  type = 'choose',
  logo,
  data,
}: {
  type?: string;
  logo: ReactNode;
  data: ChatMessageType;
}) {
  const { t } = useTranslation('flow')

  const payload: ChatMessagePayload | null =
    typeof data.message === 'string' ? null : data.message
  const [selected, setSelected] = useState<string | number | ''>(
    payload?.hisValue ?? ''
  )
  const handleSelect = (obj: { id: string | number; label: string }) => {
    if (!payload?.key || !payload.node_id) return
    if (selected) return
    const myEvent = new CustomEvent('outputMsgEvent', {
      detail: {
        nodeId: payload.node_id,
        message: data,
        data: {
          [payload.key]: obj.id
        }
      }
    });
    document.dispatchEvent(myEvent);
    setSelected(obj.id)
  }

  // download file
  const handleDownloadFile = (file: ChatMessageFile) => {
    if (!file.path || !file.name) return
    downloadFile(checkSassUrl(file.path), file.name)
  }

  // input
  const textRef = useRef<HTMLTextAreaElement | null>(null)
  const [inputSended, setInputSended] = useState(Boolean(payload?.hisValue))
  const handleSend = () => {
    if (!payload?.key || !payload.node_id || !textRef.current) return
    const val = textRef.current.value
    if (!val.trim()) return
    setInputSended(true)
    const myEvent = new CustomEvent('outputMsgEvent', {
      detail: {
        nodeId: payload.node_id,
        message: data,
        data: {
          [payload.key]: val
        }
      }
    });
    document.dispatchEvent(myEvent);
  }

  const files = useMemo(() => {
    return Array.isArray(data.files) ? data.files : []
  }, [data.files])

  // hack
  if (typeof data.files === 'string') return null

  return <div className="flex w-full">
      <div className="w-fit group max-w-[90%]">
      <div className="flex justify-between items-center mb-1">
        {data.sender ? <p className="text-xs text-text-regular">{data.sender}</p> : <p />}
        <div className={`text-right group-hover:opacity-100 opacity-0`}>
          {/* <span className="text-slate-400 text-sm">{formatStrTime(data.update_time, 'MM 月 dd 日 HH:mm')}</span> */}
        </div>
      </div>
      <div className="min-h-8 rounded-2xl border border-border/60 bg-layout px-6 py-4">
        <div className="flex gap-2">
          {logo}
          <div className="text-sm max-w-[calc(100%-24px)]">
            {/* message */}
            <div>{typeof payload?.msg === 'string' && <MessageMarkDown message={payload.msg} />}</div>
            {data.chart && <ChatChartCard chart={data.chart} />}
            {/* files */}
            <div>
              {files.map((file, index) => (
                <div
                  key={`${file.path ?? file.name ?? index}`}
                  className="flex w-52 cursor-pointer gap-2 rounded-sm border border-border bg-background-main-content px-4 py-2 shadow-sm transition-colors hover:bg-muted/50"
                  onClick={() => handleDownloadFile(file)}
                >
                  <div className="flex items-center"><WordIcon /></div>
                  <div>
                    <h1 className="text-sm font-bold">{file.name}</h1>
                    <p className="mt-1 text-xs text-text-hint">{t('chat.clickDownload')}</p>
                  </div>
                </div>
              ))}
            </div>
            {/* select or input */}
            <div className="mt-2">
              {type === 'input' ?
                <div>
                  <Textarea
                    className="w-full"
                    ref={textRef}
                    disabled={inputSended}
                    defaultValue={payload?.input_msg || payload?.hisValue}
                  />
                  <div className="flex justify-end mt-2">
                    <Button
                      className="h-8"
                      disabled={inputSended}
                      onClick={handleSend}
                    >{inputSended ? t('chat.confirmed') : t('chat.confirm')}</Button>
                  </div>
                </div>
                : <div>
                  {(payload?.options || []).map(opt => <div
                    key={opt.id}
                    className="mt-2 flex min-w-56 cursor-pointer items-center justify-between break-all rounded-xl border border-border bg-background-main-content p-4 transition-colors hover:bg-muted"
                    onClick={() => handleSelect(opt)}
                  >
                    {opt.label}
                    {selected === opt.id && <CheckCircle size={20} className="min-w-5" />}
                  </div>)
                  }
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
};
