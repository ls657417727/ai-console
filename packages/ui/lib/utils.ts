import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}


/**判断值 是否不为空 null、undefined、''、[]、{} */
export function isNotEmpty(value: unknown): boolean {
  if (value instanceof Array) {
    return value.length !== 0
  }
  if (typeof value === 'object' && value !== null) {
    return Object.keys(value as object).length !== 0
  }
  return value !== null && value !== undefined && value !== '';
}


// 下载后端返回的blob文件流
export const downloadBlob = (blob: Blob, fileName: string) => {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName // 设置下载的文件名
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  // 清理
  window.URL.revokeObjectURL(url)
  document.body.removeChild(link)
}
