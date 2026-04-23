import { AssistantIcon, FlowIcon, SkillIcon } from "@/components/bs-icons/flow";
import { useFilePreview } from "@/hooks/use-file-preview";
import { isPreviewUrl } from "@/lib/file-preview";
import { cn } from "@/lib/utils";
import { useCallback, useEffect, useMemo, type JSX } from "react";
import { AppNumType } from "../app";

const gradients = [
  'bg-amber-500',
  'bg-orange-600',
  'bg-teal-500',
  'bg-purple-600',
  'bg-blue-700'
]

type FlowType = AppNumType.SKILL | AppNumType.ASSISTANT | AppNumType.FLOW;

type AppAvatorProps = {
  id?: string | number;
  flowType?: FlowType;
  url?: string;
  className?: string;
};

export default function AppAvator({ id = 1, flowType = AppNumType.FLOW, url = '', className = '' }: AppAvatorProps) {
  const { previewUrl: imgSrc, load: loadAvatarPreview, clear: clearAvatarPreview } = useFilePreview();

  const color = useMemo(() => {
    const str = (id + '').substring(0, 4)
    let hex = '';
    for (let i = 0; i < str.length; i++) {
      hex += str.charCodeAt(i).toString(16);
    }
    const num = parseInt(hex, 16) || 0;
    return gradients[parseInt(num + '', 16) % gradients.length]
  }, [id])

  const resolveAvatarSource = useCallback((value: string) => {
    const rawUrl = value.trim();
    if (!rawUrl) return '';
    if (isPreviewUrl(rawUrl)) return rawUrl;
    const normalizedUrl = rawUrl.split('?')[0]?.split('#')[0] ?? '';
    const segments = normalizedUrl.split('/').filter(Boolean);
    return segments[segments.length - 1] ?? '';
  }, []);

  useEffect(() => {
    const rawUrl = String(url ?? '').trim();

    if (!rawUrl) {
      clearAvatarPreview();
      return;
    }

    const source = resolveAvatarSource(rawUrl);
    void loadAvatarPreview(source);
  }, [clearAvatarPreview, loadAvatarPreview, resolveAvatarSource, url]);

  if (imgSrc) {
    return <img src={imgSrc} className={cn(`w-6 h-6 rounded-sm object-cover`, className)} />
  }

  const flowIcons = {
    [AppNumType.SKILL]: <SkillIcon className="" />,
    [AppNumType.ASSISTANT]: <AssistantIcon className="" />,
    [AppNumType.FLOW]: <FlowIcon className="" />
  } satisfies Record<FlowType, JSX.Element>

  return <div className={cn(`size-6 min-w-6 p-0.5 rounded-sm flex justify-center items-center`, color, className)}>
    {flowIcons[flowType] || <FlowIcon className="" />}
  </div>
};
