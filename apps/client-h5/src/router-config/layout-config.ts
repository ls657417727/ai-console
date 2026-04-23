import type { UIMatch } from "react-router-dom";

export enum MobileHeaderMode {
  DEFAULT = "default",
  HIDDEN = "hidden",
  CUSTOM = "custom",
}

export enum MobileHeaderStyle {
  SOLID = "solid",
  OVERLAY = "overlay",
}

export enum MobileTabBarMode {
  AUTO = "auto",
  SHOW = "show",
  HIDE = "hide",
}

export enum MobileHeaderActionKey {
  NONE = "none",
  BACK = "back",
  HISTORY = "history",
  SEARCH = "search",
  DASHBOARD = "dashboard",
}

export enum MobileHeaderCustomKey {
  AGENT_SEARCH = "agent-search",
}

export enum AppPrimaryRouteKey {
  WORKSPACE = "workspace",
  CHAT = "chat",
  AGENT = "agent",
  KNOWLEDGE = "knowledge",
  MY = "my",
}

export type MobileHeaderConfig = {
  backFallbackTo?: string;
  customKey?: MobileHeaderCustomKey;
  left?: MobileHeaderActionKey;
  mode: MobileHeaderMode;
  right?: MobileHeaderActionKey | MobileHeaderActionKey[];
  style?: MobileHeaderStyle;
  title?: string;
};

export type MobileTabBarConfig = {
  mode: MobileTabBarMode;
  primaryKey?: AppPrimaryRouteKey;
};

export type MobilePageLayoutConfig = {
  header: MobileHeaderConfig;
  tabBar: MobileTabBarConfig;
};

export type MobileRouteHandle = {
  layout: MobilePageLayoutConfig;
};

export const DEFAULT_MOBILE_PAGE_LAYOUT: MobilePageLayoutConfig = {
  header: {
    left: MobileHeaderActionKey.NONE,
    mode: MobileHeaderMode.HIDDEN,
    right: MobileHeaderActionKey.NONE,
    style: MobileHeaderStyle.SOLID,
  },
  tabBar: {
    mode: MobileTabBarMode.HIDE,
  },
};

export function createMobileRouteHandle(
  layout: MobilePageLayoutConfig
): MobileRouteHandle {
  return {
    layout,
  };
}

export function isMobileRouteHandle(
  handle: unknown
): handle is MobileRouteHandle {
  if (!handle || typeof handle !== "object") {
    return false;
  }

  return "layout" in handle;
}

export function getCurrentMobileLayoutConfig(
  matches: UIMatch[]
): MobilePageLayoutConfig {
  const matchedRoute = [...matches]
    .reverse()
    .find((match): match is UIMatch<unknown, MobileRouteHandle> =>
      isMobileRouteHandle(match.handle)
    );

  return matchedRoute?.handle.layout ?? DEFAULT_MOBILE_PAGE_LAYOUT;
}

export function shouldShowMobileTabBar(
  config: MobilePageLayoutConfig
): boolean {
  if (config.tabBar.mode === MobileTabBarMode.SHOW) {
    return true;
  }

  if (config.tabBar.mode === MobileTabBarMode.HIDE) {
    return false;
  }

  return Boolean(config.tabBar.primaryKey);
}

export function normalizeHeaderActionKeys(
  action:
    | MobileHeaderActionKey
    | MobileHeaderActionKey[]
    | undefined
): MobileHeaderActionKey[] {
  if (!action) {
    return [];
  }

  return Array.isArray(action) ? action : [action];
}

export function isOverlayMobileHeader(config: MobileHeaderConfig): boolean {
  return config.style === MobileHeaderStyle.OVERLAY;
}
