import { useState, useRef, useEffect, type ReactNode } from "react";
import ChatInput from "./ChatInput";
import ChatMessages from "./ChatMessages";
import { type InputFormSchema } from "./chat-type";
import { useTheme } from "@/context/theme-provider";

type ChatPayload = {
  nodeId?: string;
  msg?: string;
  category?: string;
  extra?: string;
  files?: string[];
  source?: number;
  message_id?: string;
};

type ChatBeforeSend = (action: string, payload: ChatPayload) => Record<string, unknown>;

type ChatProps = {
  stop?: boolean;
  debug?: boolean;
  autoRun?: boolean;
  logo?: ReactNode | null;
  clear?: boolean;
  form?: boolean;
  useName?: string;
  inputForm?: InputFormSchema | null;
  guideWord?: string;
  wsUrl?: string;
  onBeforSend: ChatBeforeSend;
  version?: string;
  loadMore?: () => void;
};

const BackgroundDotCanvas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let width = 0;
    let height = 0;
    
    const resize = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      draw();
    };
    
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = resolvedTheme === 'dark'
        ? 'rgba(255, 255, 255, 0.08)'
        : 'rgba(0, 0, 0, 0.05)';
      const spacing = 16;
      const radius = 1;
      
      for (let x = 0; x < width; x += spacing) {
        for (let y = 0; y < height; y += spacing) {
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
    
    window.addEventListener('resize', resize);
    resize();
    
    return () => window.removeEventListener('resize', resize);
  }, [resolvedTheme]);
  
  return (
    <canvas 
      ref={canvasRef} 
      className="absolute inset-0 z-0 pointer-events-none" 
      style={{ width: '100%', height: '100%' }} 
    />
  );
};

export default function Chat({
  stop = false,
  debug = false,
  autoRun = false,
  logo = null,
  clear = false,
  form = false,
  useName = '',
  inputForm = null,
  guideWord = '',
  wsUrl = '',
  onBeforSend,
  version,
  loadMore = () => { }
}: ChatProps) {
  const [loading, setLoading] = useState(autoRun)

  return (
    <div className="relative h-full min-h-0 flex flex-col overflow-hidden">
      <BackgroundDotCanvas />
      <div className="relative h-full flex flex-col min-h-0 z-10 w-full">
        <ChatMessages debug={debug} version={version} logo={logo} useName={useName} guideWord={guideWord} loadMore={loadMore}></ChatMessages>
        <ChatInput autoRun={autoRun} version={version} clear={clear} form={form} wsUrl={wsUrl} inputForm={inputForm} onBeforSend={onBeforSend} onLoad={() => setLoading(false)} ></ChatInput>
      </div>
    </div>
  )
};
