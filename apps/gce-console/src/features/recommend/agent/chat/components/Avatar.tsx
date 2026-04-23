import { useFilePreview } from "@/hooks/use-file-preview";
import { isPreviewUrl } from "@/lib/file-preview";
import { cn } from "@/lib/utils";
import { useCallback, useEffect, useMemo, type JSX } from "react";
import { PixelImage } from "@gce/ui";

type AppAvatorProps = {
  id?: string | number;
  url?: string;
  className?: string;
};

export default function AppAvator({ url = '', className = '' }: AppAvatorProps) {
  const { previewUrl: imgSrc, load: loadAvatarPreview, clear: clearAvatarPreview } = useFilePreview();
  const previewUrlFromProps = useMemo(() => {
    const rawUrl = String(url ?? '').trim();
    return isPreviewUrl(rawUrl) ? rawUrl : '';
  }, [url]);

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

    if (isPreviewUrl(rawUrl)) {
      clearAvatarPreview();
      return;
    }

    const source = resolveAvatarSource(rawUrl);
    void loadAvatarPreview(source);
  }, [clearAvatarPreview, loadAvatarPreview, resolveAvatarSource, url]);

  const displayImgSrc = previewUrlFromProps || imgSrc;

  if (displayImgSrc) {
    return (
      <PixelImage
        src={displayImgSrc}
        alt="agent avatar"
        className={cn("size-[80px]", className)}
        imageClassName="rounded-[50%]"
        customGrid={{ rows: 4, cols: 4 }}
        colorRevealDelay={0}
      />
    )
  }

  return <div className={cn(`size-[80px] rounded-[50%] p-0.5 flex justify-center items-center`, className)}>
  </div>
};
