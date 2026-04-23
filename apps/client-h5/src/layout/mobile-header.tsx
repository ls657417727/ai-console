import { useEffect, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  LayoutDashboard,
  Search,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
// import HistoryDrawer from "@/pages/home/components/history-drawer";
import { useAuth } from "@/context/auth-provider";
import {
  getHomeConversationPath,
  takeHomeReturnConversationId,
} from "@/pages/home/shared";
import { cn } from "@/lib/utils";
import {
  MOBILE_HEADER_SEARCH_EVENT,
  MOBILE_HEADER_VISIBILITY_EVENT,
  type MobileHeaderSearchDetail,
  type MobileHeaderVisibilityDetail,
} from "@/layout/mobile-header-events";
import {
  MobileHeaderActionKey,
  MobileHeaderStyle,
  normalizeHeaderActionKeys,
  type MobileHeaderConfig,
} from "@/router-config/layout-config";

type MobileHeaderProps = {
  config: MobileHeaderConfig;
  hasTabBar?: boolean;
  overlayProgress?: number;
  rightSlot?: ReactNode | null;
};

function HeaderIconButton({
  ariaLabel,
  children,
  onClick,
}: {
  ariaLabel: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      aria-label={ariaLabel}
      className="flex h-11 w-11 items-center justify-center rounded-full transition active:scale-95"
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

export default function MobileHeader({
  config,
  hasTabBar = false,
  overlayProgress = 0,
  rightSlot = null,
}: MobileHeaderProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { defaultEntryPath } = useAuth();
  const isOverlay = config.style === MobileHeaderStyle.OVERLAY;
  const rightActions = normalizeHeaderActionKeys(config.right);
  const title = config.title ? t(config.title, { defaultValue: config.title }) : "";
  const overlayOpacity = Math.min(Math.max(overlayProgress, 0), 1);
  const [forceHidden, setForceHidden] = useState(false);

  useEffect(() => {
    const handleVisibility = (event: Event) => {
      const customEvent = event as CustomEvent<MobileHeaderVisibilityDetail>;
      setForceHidden(Boolean(customEvent.detail.hidden));
    };

    window.addEventListener(MOBILE_HEADER_VISIBILITY_EVENT, handleVisibility);

    return () => {
      window.removeEventListener(MOBILE_HEADER_VISIBILITY_EVENT, handleVisibility);
    };
  }, []);

  function handleBack() {
    if (hasTabBar) {
      const pendingConversationId = takeHomeReturnConversationId();
      navigate(
        pendingConversationId
          ? getHomeConversationPath(pendingConversationId)
          : "/app/home",
      );
      return;
    }

    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
      return;
    }

    if (config.backFallbackTo) {
      navigate(
        config.backFallbackTo === "/app/workspace"
          ? defaultEntryPath
          : config.backFallbackTo,
      );
    }
  }

  function renderAction(
    action: MobileHeaderActionKey,
    slot: "left" | "right",
    index = 0
  ) {
    if (action === MobileHeaderActionKey.NONE) {
      return null;
    }

    if (action === MobileHeaderActionKey.BACK) {
      return (
        <HeaderIconButton
          ariaLabel={t("common.back", { defaultValue: "返回" })}
          key={`${slot}-${action}-${index}`}
          onClick={handleBack}
        >
          <ChevronLeft className="h-6 w-6" />
        </HeaderIconButton>
      );
    }

    if (action === MobileHeaderActionKey.SEARCH) {
      return (
        <HeaderIconButton
          ariaLabel={t("agent.search.placeholder")}
          key={`${slot}-${action}-${index}`}
          onClick={() => {
            const detail: MobileHeaderSearchDetail = {
              handled: false,
            };

            window.dispatchEvent(
              new CustomEvent<MobileHeaderSearchDetail>(
                MOBILE_HEADER_SEARCH_EVENT,
                {
                  detail,
                }
              )
            );

            if (!detail.handled) {
              navigate("/app/agent/search");
            }
          }}
        >
          <Search className="h-5 w-5" />
        </HeaderIconButton>
      );
    }

    if (action === MobileHeaderActionKey.DASHBOARD) {
      return (
        <HeaderIconButton
          ariaLabel={t("nav.workspace", { defaultValue: "工作台" })}
          key={`${slot}-${action}-${index}`}
          onClick={() => {
            navigate(defaultEntryPath);
          }}
        >
          <LayoutDashboard className="h-5 w-5" />
        </HeaderIconButton>
      );
    }

    if (action === MobileHeaderActionKey.HISTORY) {
      return (
        // <HistoryDrawer
        //   className="h-11 w-11"
        //   iconClassName="h-5 w-5"
        //   key={`${slot}-${action}-${index}`}
        // />
        null
      );
    }

    return null;
  }

  return (
    <header
      className={cn(
        "top-0 z-20 pt-[env(safe-area-inset-top)]",
        isOverlay ? "sticky" : "sticky bg-background/95 backdrop-blur",
        forceHidden && "opacity-0 pointer-events-none"
      )}
      style={
        isOverlay
          ? {
            backgroundColor: `rgba(255, 255, 255, ${overlayOpacity})`,
            borderBottom: `1px solid rgba(229, 231, 235, ${overlayOpacity})`,
            marginBottom: "calc(var(--mobile-header-offset, 0px) * -1)",
          }
          : undefined
      }
    >
      <div className="relative h-11">
        <div className="absolute left-0 top-0 flex h-11 w-11 items-center justify-start">
          {renderAction(config.left ?? MobileHeaderActionKey.NONE, "left")}
        </div>
        <div className="flex h-11 items-center justify-center px-[5.75rem]">
          <h1
            className={cn(
              "pointer-events-none truncate text-center text-base font-semibold leading-tight"
            )}
          >
            {title}
          </h1>
        </div>
        <div className="absolute right-0 top-0 flex h-11 min-w-11 items-center justify-end gap-1">
          {rightSlot ??
            rightActions.map((action, index) =>
              renderAction(action, "right", index)
            )}
        </div>
      </div>
    </header>
  );
}
