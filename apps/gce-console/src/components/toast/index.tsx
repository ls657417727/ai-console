// @ts-nocheck
import SvgIcon from "../common/svg-icon"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@gce/ui/components/toast"
import { useToast } from "@/hooks/use-toast"
import type { ReactNode } from "react"
type Type = "info" | "success" | "warning" | "error"
type IconProps = {
  type: Type | null | undefined
}
export const ToastIcon = ({ type }: IconProps) => {
  if (!type) return <></>
  const Object: Record<Type, ReactNode> = {
    info: <SvgIcon name="info"></SvgIcon>,
    success: <SvgIcon name="success"></SvgIcon>,
    warning: <SvgIcon name="warning"></SvgIcon>,
    error: <SvgIcon name="error"></SvgIcon>,
  }
  return Object[type]
}
export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props} duration={4000}>
            <div className=" self-start">
              <ToastIcon type={props.variant} />
            </div>
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription className="whitespace-pre-wrap" key={'description' + id}>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
