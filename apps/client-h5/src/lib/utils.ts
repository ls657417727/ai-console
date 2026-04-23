import dayjs from "dayjs";
import { clsx, type ClassValue } from "clsx";
import { fileContentGet } from "@/servers/api/atai-agent/system/file/file";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
// 降级方案：使用 execCommand
const fallbackCopyText = (text: string): boolean => {
  const textArea = document.createElement('textarea')
  textArea.value = text

  // 确保在移动端和各种浏览器上不抖动且不可见
  textArea.style.position = 'fixed'
  textArea.style.left = '-9999px'
  textArea.style.top = '0'
  textArea.style.opacity = '0'
  document.body.appendChild(textArea)

  textArea.focus()
  textArea.select()

  try {
    const successful = document.execCommand('copy')
    document.body.removeChild(textArea)
    return successful
  } catch (err) {
    console.error('Fallback copy failed:', err)
    document.body.removeChild(textArea)
    return false
  }
}
export async function copyText(text: string) {

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return fallbackCopyText(text);
    }
  }

  return fallbackCopyText(text);
}

export function formatDate(value: Date | string | number, format = "YYYY-MM-DD HH:mm:ss") {
  return dayjs(value).format(format);
}

export function formatStrTime(value?: string, format = "YYYY-MM-DD HH:mm") {
  if (!value) return "";
  return dayjs(value).format(format);
}

const imgCache = new Map<string, string>();

export async function getImageUrlById(id?: string | null) {
  if (!id) return "";

  const normalizedId = id.trim();
  if (!normalizedId) return "";

  const cached = imgCache.get(normalizedId);
  if (cached) return cached;

  const { data, error } = await fileContentGet(
    { id: normalizedId },
    { responseType: "blob", hideToast: true },
  );

  if (error || !data) {
    console.error("Failed to fetch image by id:", error);
    return "";
  }

  const blob = new Blob([data as BlobPart], { type: "image/jpeg" });
  const imgUrl = URL.createObjectURL(blob);
  imgCache.set(normalizedId, imgUrl);
  return imgUrl;
}


/**判断值 是否不为空 null、undefined、''、[]、{} */
export function isNotEmpty(value: unknown): boolean {
  if (value instanceof Array) {
    return value.length !== 0
  }
  if (typeof value === 'object' && value !== null) {
    return Object.keys(value).length !== 0
  }
  return value !== null && value !== undefined && value !== ''
}

export function isAppleMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false

  const { userAgent, platform, maxTouchPoints = 0 } = navigator
  const isIOS = /iPad|iPhone|iPod/i.test(userAgent)
  const isIPadOS = platform === "MacIntel" && maxTouchPoints > 1
  if(import.meta.env.DEV) {
    console.log('是否是苹果设备', {
      isIOS,
      isIPadOS,
      userAgent,
      platform,
      maxTouchPoints,
    })
  }
  return isIOS || isIPadOS
}
