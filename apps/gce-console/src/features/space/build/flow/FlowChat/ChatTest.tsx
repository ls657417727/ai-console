import { Button } from "@gce/ui";
import { getApiBasePath } from "@/lib/base-ur";
import { generateUUID } from "@/lib/flowCompatible";
import { locationContext } from "@/contexts/locationContext";
import { GripVertical, Maximize2, Minus, X } from "lucide-react";
import SvgIcon from '@/components/common/svg-icon';
import {
  forwardRef,
  useContext,
  useImperativeHandle,
  useState,
  useRef,
  useEffect,
  type ComponentProps,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { useTranslation } from "react-i18next";
import ChatPane from "./ChatPane";
import { cloneDeep } from "lodash-es";
import { useAuth } from "@/context/auth-provider";

export type ChatTestHandle = {
  run: (flow: ChatTestFlow) => void
  close: () => void
}

export type ChatTestFlow = ComponentProps<typeof ChatPane>['flow']

type ChatTestProps = object

// ref
export const ChatTest = forwardRef<ChatTestHandle, ChatTestProps>((props, ref) => {
  const [open, setOpen] = useState(false);
  const [chatId, setChatId] = useState("");
  const [flow, setFlow] = useState<ChatTestFlow | null>(null);
  const [small, setSmall] = useState(false);
  const { appConfig } = useContext(locationContext);
  const { t } = useTranslation('flow');
  const [width, setWidth] = useState(window.innerWidth / 2.5);
  const resizableRef = useRef<HTMLDivElement | null>(null);
  const { userInfo } = useAuth()

  // Expose a `run` method through the `ref` to control the sheet's state
  useImperativeHandle(ref, () => ({
    run: (flow: ChatTestFlow) => {
      setOpen(false);
      setTimeout(() => {
        setOpen(true);  // 通过 `run` 方法打开 `Sheet`
        setSmall(false);

        // 克隆flow用于调试
        setFlow(cloneDeep(flow));
        setChatId(`test_${generateUUID(16)}`);
      }, 0);
    },
    close() {
      handleClose();
    }
  }));

  const handleClose = () => {
    setOpen(false);

    const event = new CustomEvent('nodeLogEvent', {
      detail: {
        nodeId: '*', action: 'normal', data: []
      }
    });
    window.dispatchEvent(event);
  };

  const handleMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    e.preventDefault();
  };

  const handleMouseMove = (e: MouseEvent) => {
    const newWidth = window.innerWidth - e.clientX;
    if (newWidth > 600 && newWidth < window.innerWidth) {
      setWidth(newWidth);
    }
  };

  const handleMouseUp = () => {
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };

  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  if (!open) return null;

  const host = appConfig.websocketHost || window.location.host;
  const basePath = getApiBasePath();
  return (
    <div
      ref={resizableRef}
      className={`${small ? 'bottom-2 right-4 w-52' : 'h-[calc(100%-8px)] top-2 right-2'} fixed z-[50] flex flex-col overflow-hidden rounded-2xl border border-border bg-background-main-content shadow-2xl transition-all`}
      style={{ width: small ? '13rem' : `${width}px` }}
    >
      <div className="z-10 flex w-full shrink-0 items-center justify-between gap-2 border-b border-border/60 bg-background-main-content/85 px-3 py-2 backdrop-blur-sm shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div className="flex gap-2 items-center">
          <SvgIcon width={24} height={24} name='debug-preview'></SvgIcon>
          <span className="bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] bg-clip-text text-transparent font-medium text-lg">{t('workflowPreview')}</span>
        </div>
        <div className="flex gap-2">
          <Button
            size="icon"
            variant="outline"
            className="rounded-sm shadow-md size-4 p-0.5"
            onClick={() => setSmall(!small)}
          >{small ? <Maximize2 /> : <Minus />}</Button>
          <Button
            size="icon"
            variant="destructive"
            className="rounded-sm shadow-md size-4 p-0.5"
            onClick={handleClose}
          ><X /></Button>
        </div>
      </div>
      <div className={`relative flex-1 overflow-hidden ${small ? 'hidden' : ''}`} onKeyDown={(e) => e.stopPropagation()}>
        {flow && (
          <ChatPane
            autoRun
            chatId={chatId}
            flow={flow}
            wsUrl={`${host}${basePath}/atai-agent-platform/api/v1/workflow/chat/${flow.id}?user_id=${userInfo?.id}`}
          />
        )}
      </div>
      {!small && <div
        className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize flex items-center"
        onMouseDown={handleMouseDown}
      ><GripVertical className="min-w-3 text-text-hint" /></div>}
    </div>
  );
});

export default ChatTest;
