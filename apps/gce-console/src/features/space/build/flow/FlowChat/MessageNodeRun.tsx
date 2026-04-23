import { useTranslation } from "react-i18next";
import { LoadIcon } from "@/components/bs-icons/loading";
import { type ChatMessageType } from "./chat-type";

type MessageNodeRunProps = {
  data: ChatMessageType
}

export default function MessageNodeRun({ data }: MessageNodeRunProps) {
  const { t } = useTranslation('flow')
  const payload = typeof data.message === 'string' ? null : data.message
  const nodeName = typeof payload?.name === 'string' ? payload.name : ''

  return <div className="py-1">
    <div className="rounded-sm border">
      <div className="flex justify-between items-center px-4 py-2 cursor-pointer">
        <div className="flex items-center font-bold gap-2 text-sm">
          {
            <LoadIcon className="text-primary duration-300" />
          }
          <span>{t('runningNode', { nodeName })}</span>
        </div>
      </div>
    </div>
  </div>
};
