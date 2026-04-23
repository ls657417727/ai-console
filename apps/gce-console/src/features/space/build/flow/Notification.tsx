import { Popover, PopoverContent, PopoverTrigger, Button, Alert, AlertDescription, AlertTitle } from "@gce/ui";
import {
  Bell,
  CircleCheckIcon,
  CircleX,
  InfoIcon,
  Trash2,
  TriangleAlertIcon,
  X,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/context/theme-provider";
import useFlowStore from "./flowStore";

export default function Notification() {
  const { t } = useTranslation('flow');
  const { resolvedTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const isDark = resolvedTheme === "dark";

  const notifications = useFlowStore((state) => state.notifications);
  const clearNotifications = useFlowStore((state) => state.clearNotifications);

  const renderNotificationIcon = (type: "success" | "error" | "info" | "warning") => {
    switch (type) {
      case "success":
        return <CircleCheckIcon className="h-4 w-4 text-success" />;
      case "error":
        return <CircleX className="h-4 w-4 text-error" />;
      case "warning":
        return <TriangleAlertIcon className="h-4 w-4 text-warning" />;
      case "info":
      default:
        return <InfoIcon className="h-4 w-4 text-info" />;
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size="icon" variant="outline" className="relative size-8 border-border bg-background-main-content">
          <Bell size={16} />
          {notifications.length > 0 && <div className="absolute top-1 right-1 rounded-full bg-status-red size-1.5"></div>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="h-[500px] w-[400px] cursor-pointer border-border bg-background-main-content p-2 pb-10">
        <div className="text-md flex flex-row justify-between pl-3 font-medium text-foreground">
          {t("flow.notification")}
          <div className="flex gap-3 pr-3">
            <button
              className="text-foreground hover:text-status-red"
              onClick={clearNotifications}
            >
              <Trash2 className="h-[1.1rem] w-[1.1rem]" />
            </button>
            <button
              className="text-foreground hover:text-status-red"
              onClick={() => setOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="text-high-foreground mt-3 flex h-full w-full flex-col overflow-y-scroll scrollbar-hide">
          {notifications.length > 0 ? (
            notifications.map((notification, index) => (
              <Alert data-type={notification.type} // 设置数据属性
                className="mb-2 rounded-sm border p-4
                                data-[type=success]:border-success/40
                                data-[type=error]:border-error/40
                                data-[type=warning]:border-warning/40
                                data-[type=info]:border-primary/40
                                data-[type=success]:bg-success/10
                                data-[type=error]:bg-error/10
                                data-[type=warning]:bg-warning/10
                                data-[type=info]:bg-primary/10"
                key={index}
              >
                {renderNotificationIcon(notification.type)}
                <AlertTitle>{notification.title}</AlertTitle>
                <AlertDescription className="break-words whitespace-pre-wrap overflow-wrap-anywhere">
                  {notification.description}
                </AlertDescription>
              </Alert>
            ))
          ) : (
            <div className="flex h-full w-full items-center justify-center pb-16 text-ring">
              {t("flow.noNewNotifications")}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
