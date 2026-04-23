import { NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  AgentTabBarIcon,
  KnowledgeTabBarIcon,
  MineTabBarIcon,
  WorkspaceTabBarIcon,
} from "@/components/icons";
import { useAuth } from "@/context/auth-provider";
import { AppPrimaryRouteKey } from "@/router-config/layout-config";

export const MOBILE_TAB_BAR_HEIGHT = 56;

function renderTabIcon(key: AppPrimaryRouteKey, isActive: boolean = false) {
  switch (key) {
    case AppPrimaryRouteKey.WORKSPACE:
      return <WorkspaceTabBarIcon isActive={isActive} />;
    case AppPrimaryRouteKey.AGENT:
      return <AgentTabBarIcon isActive={isActive} />;
    case AppPrimaryRouteKey.KNOWLEDGE:
      return <KnowledgeTabBarIcon isActive={isActive} />;
    case AppPrimaryRouteKey.MY:
      return <MineTabBarIcon isActive={isActive} />;
    default:
      return null;
  }
}

export default function MobileTabBar() {
  const { t } = useTranslation();
  const { tabBarMenus } = useAuth();
  const location = useLocation();
  const getLinkClassName = (isActive: boolean) =>
    [
      "flex min-w-14 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[12px] leading-none transition-colors",
      isActive ? "text-primary fill-primary font-500" : "text-text-regular",
    ].join(" ");
  if (!tabBarMenus.length) {
    return null;
  }

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/90 px-3 pt-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] backdrop-blur"
      style={{
        minHeight: `calc(${MOBILE_TAB_BAR_HEIGHT}px + env(safe-area-inset-bottom))`,
      }}
    >
      <div className="mx-auto flex w-full max-w-screen-sm items-center justify-around text-xs">
        {tabBarMenus.map((tab) => {
          const label = tab.labelKey
            ? t(tab.labelKey, { defaultValue: tab.defaultLabel })
            : tab.defaultLabel;
          const isTabActive =
            location.pathname === tab.to ||
            (!tab.end && tab.to !== "/" && location.pathname.startsWith(`${tab.to}/`));

          return (
            <NavLink
              key={tab.key}
              to={tab.to}
              className={({ isActive }) => getLinkClassName(isActive)}
              end={tab.end}
            >
              {renderTabIcon(tab.key, isTabActive)}
              <span>{label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
