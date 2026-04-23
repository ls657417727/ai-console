import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import MobileHeader from "@/layout/mobile-header";
import { MobileHeaderRightSlotProvider } from "@/layout/mobile-header-slot";
import MobileTabBar, {
  MOBILE_TAB_BAR_HEIGHT,
} from "@/layout/mobile-tab-bar";
import { useAuth } from "@/context/auth-provider";
import { cn } from "@/lib/utils";
import { AgentSearchRouteShell } from "@/pages/agent/components/agent-search-shell";
import {
  MobileHeaderCustomKey,
  MobileHeaderMode,
  isOverlayMobileHeader,
  shouldShowMobileTabBar,
  type MobilePageLayoutConfig,
} from "@/router-config/layout-config";

type MobileCustomShellProps = {
  children: ReactNode;
  contentClassName?: string;
};

const MOBILE_HEADER_FADE_DISTANCE = 40;

const mobileCustomShellRegistry: Record<
  MobileHeaderCustomKey,
  ComponentType<MobileCustomShellProps>
> = {
  [MobileHeaderCustomKey.AGENT_SEARCH]: AgentSearchRouteShell,
};

export default function MobilePageLayout({
  children,
  config,
}: {
  children: ReactNode;
  config: MobilePageLayoutConfig;
}) {
  const { tabBarMenus } = useAuth();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const showTabBar = shouldShowMobileTabBar(config) && tabBarMenus.length > 0;
  const mobileTabBarOffset = `calc(${MOBILE_TAB_BAR_HEIGHT}px + env(safe-area-inset-bottom))`;
  const isOverlayHeader =
    config.header.mode === MobileHeaderMode.DEFAULT &&
    isOverlayMobileHeader(config.header);
  const [overlayProgress, setOverlayProgress] = useState(0);
  const [headerRightSlot, setHeaderRightSlot] = useState<ReactNode | null>(
    null
  );
  const contentClassName = cn(
    showTabBar && "pb-[var(--mobile-tab-bar-offset)]"
  );
  const layoutStyle = {
    ["--mobile-header-offset" as string]:
      "calc(env(safe-area-inset-top) + 2.75rem)",
    ["--mobile-tab-bar-offset" as string]: mobileTabBarOffset,
  };

  useEffect(() => {
    if (!isOverlayHeader) {
      setOverlayProgress(0);
      return;
    }

    let frameId = 0;
    const scrollTarget = scrollContainerRef.current ?? window;

    const getScrollTop = () => {
      if (scrollTarget instanceof Window) {
        return window.scrollY;
      }

      return scrollTarget.scrollTop;
    };

    const updateOverlayProgress = () => {
      const nextProgress = Math.min(
        getScrollTop() / MOBILE_HEADER_FADE_DISTANCE,
        1
      );
      setOverlayProgress(nextProgress);
      frameId = 0;
    };

    const handleScroll = () => {
      if (frameId) {
        return;
      }

      frameId = window.requestAnimationFrame(updateOverlayProgress);
    };

    updateOverlayProgress();
    scrollTarget.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      scrollTarget.removeEventListener("scroll", handleScroll);
    };
  }, [isOverlayHeader]);

  if (
    config.header.mode === MobileHeaderMode.CUSTOM &&
    config.header.customKey
  ) {
    const CustomShell = mobileCustomShellRegistry[config.header.customKey];

    if (CustomShell) {
      return (
        <div
          className="mx-auto flex min-h-svh w-full flex-col bg-background text-foreground"
          style={layoutStyle}
        >
          <CustomShell>
            {children}
          </CustomShell>
          {showTabBar ? <MobileTabBar /> : null}
        </div>
      );
    }
  }

  return (
    <MobileHeaderRightSlotProvider setRightSlot={setHeaderRightSlot}>
      <div
        ref={scrollContainerRef}
        className="mx-auto flex h-svh overflow-auto w-full flex-col bg-background text-foreground text-text-primary"
        style={layoutStyle}
      >
        {config.header.mode === MobileHeaderMode.DEFAULT ? (
          <MobileHeader
            config={config.header}
            hasTabBar={showTabBar}
            overlayProgress={overlayProgress}
            rightSlot={headerRightSlot}
          />
        ) : null}
        <main className={cn(contentClassName, isOverlayHeader && "relative")}>
          {children}
        </main>
        {showTabBar ? <MobileTabBar /> : null}
      </div>
    </MobileHeaderRightSlotProvider>
  );
}
