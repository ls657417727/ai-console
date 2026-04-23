import { AppPrimaryRouteKey } from "@/router-config/layout-config";
import type { SysMenuTreeVO } from "@/servers";

export const MOBILE_MENU_ROOT_CODE = "ai-client-h5";
export const DEFAULT_MOBILE_ENTRY_PATH = "/app/home";

export type MobileTabBarMenuItem = {
  key: AppPrimaryRouteKey;
  to: string;
  labelKey?: string;
  defaultLabel: string;
  end?: boolean;
};

type MobileMenuMeta = {
  activeMenu?: string;
  fullScreen?: boolean;
  hideMenu: boolean;
  i18n?: string;
  spaceType?: number;
};

type MenuTreeNode = SysMenuTreeVO & {
  children?: MenuTreeNode[];
};

type SupportedPrimaryRouteMeta = {
  defaultLabel: string;
  defaultLabelKey: string;
  end?: boolean;
  key: AppPrimaryRouteKey;
};

type SupportedPrimaryPath =
  | "/app/agent"
  | "/app/knowledge"
  | "/app/my"
  | "/app/workspace";

export type DerivedMobileMenuState = {
  activeMenuTree: SysMenuTreeVO[];
  allowAllPaths: string[];
  allowedPaths: string[];
  defaultEntryPath: string;
  menuPath: string[];
  tabBarMenus: MobileTabBarMenuItem[];
};

const SUPPORTED_PRIMARY_ROUTE_META: Record<
  SupportedPrimaryPath,
  SupportedPrimaryRouteMeta
> = {
  "/app/agent": {
    defaultLabel: "智能体",
    defaultLabelKey: "nav.agent",
    key: AppPrimaryRouteKey.AGENT,
  },
  "/app/knowledge": {
    defaultLabel: "知识库",
    defaultLabelKey: "nav.knowledge",
    key: AppPrimaryRouteKey.KNOWLEDGE,
  },
  "/app/my": {
    defaultLabel: "我的",
    defaultLabelKey: "nav.my",
    key: AppPrimaryRouteKey.MY,
  },
  "/app/workspace": {
    defaultLabel: "工作台",
    defaultLabelKey: "nav.workspace",
    end: true,
    key: AppPrimaryRouteKey.WORKSPACE,
  },
};

export function normalizeMenuPath(path?: string): string {
  if (!path) {
    return "";
  }

  const withLeadingSlash = path.startsWith("/") ? path : `/${path}`;
  const normalizedPath = withLeadingSlash.replace(/\/+$/, "");
  return normalizedPath || "/";
}

export function isSupportedMobilePrimaryPath(
  path: string,
): path is SupportedPrimaryPath {
  return path in SUPPORTED_PRIMARY_ROUTE_META;
}

export function getMenuMeta(item: Pick<SysMenuTreeVO, "ext">): MobileMenuMeta {
  try {
    const extObject = JSON.parse(item.ext || "{}") as MobileMenuMeta;

    return {
      activeMenu: extObject.activeMenu,
      fullScreen: extObject.fullScreen ?? false,
      hideMenu: extObject.hideMenu ?? false,
      i18n: extObject.i18n,
      spaceType: extObject.spaceType,
    };
  } catch (error) {
    console.error("菜单字段ext配置error", error);

    return {
      activeMenu: undefined,
      fullScreen: false,
      hideMenu: false,
      i18n: undefined,
      spaceType: undefined,
    };
  }
}

function flattenMenus(items: SysMenuTreeVO[] = []): SysMenuTreeVO[] {
  const flattened: SysMenuTreeVO[] = [];

  items.forEach((item) => {
    const { children, ...rest } = item;
    flattened.push({
      ...rest,
      children: undefined,
    });

    if (children?.length) {
      flattened.push(...flattenMenus(children));
    }
  });

  return flattened;
}

function buildMenuTree(items: SysMenuTreeVO[]): MenuTreeNode[] {
  const itemMap = new Map<string, MenuTreeNode>();
  const rootNodes: MenuTreeNode[] = [];

  items.forEach((item) => {
    itemMap.set(item.id, {
      ...item,
      children: [],
    });
  });

  itemMap.forEach((node) => {
    const parentId = node.parentId;
    const isRootNode = parentId == null || parentId === "" || parentId === "0";

    if (isRootNode) {
      rootNodes.push(node);
      return;
    }

    const parentNode = itemMap.get(String(parentId));

    if (!parentNode) {
      rootNodes.push(node);
      return;
    }

    parentNode.children = parentNode.children || [];
    parentNode.children.push(node);
  });

  return rootNodes;
}

function sortMenuTree(items: MenuTreeNode[]): MenuTreeNode[] {
  return [...items]
    .sort((left, right) => (left.sort ?? 0) - (right.sort ?? 0))
    .map((item) => ({
      ...item,
      children: item.children?.length ? sortMenuTree(item.children) : [],
    }));
}

function buildTabBarMenuItem(item: SysMenuTreeVO, path: SupportedPrimaryPath) {
  const routeMeta = SUPPORTED_PRIMARY_ROUTE_META[path];
  const { i18n } = getMenuMeta(item);

  return {
    defaultLabel: item.name?.trim() || routeMeta.defaultLabel,
    end: routeMeta.end,
    key: routeMeta.key,
    labelKey: i18n || routeMeta.defaultLabelKey,
    to: path,
  } satisfies MobileTabBarMenuItem;
}

export function deriveMobileMenuState(
  rawMenus?: SysMenuTreeVO[],
): DerivedMobileMenuState {
  if (!rawMenus?.length) {
    return {
      activeMenuTree: [],
      allowAllPaths: [],
      allowedPaths: [],
      defaultEntryPath: DEFAULT_MOBILE_ENTRY_PATH,
      menuPath: [],
      tabBarMenus: [],
    };
  }

  const rebuiltTree = sortMenuTree(buildMenuTree(flattenMenus(rawMenus)));
  const activeMenuTree = rebuiltTree.filter(
    (item) => item.code === MOBILE_MENU_ROOT_CODE,
  );

  const allowAllPathSet = new Set<string>();
  const allowAllPaths: string[] = [];
  const allowedPathSet = new Set<string>();
  const visiblePathSet = new Set<string>();
  const allowedPaths: string[] = [];
  const menuPath: string[] = [];
  const tabBarMenus: MobileTabBarMenuItem[] = [];

  const walk = (items: MenuTreeNode[]) => {
    items.forEach((item) => {
      const normalizedPath = normalizeMenuPath(item.linkUrl);

      if (item.type === 2 && normalizedPath) {
        if (!allowAllPathSet.has(normalizedPath)) {
          allowAllPathSet.add(normalizedPath);
          allowAllPaths.push(normalizedPath);
        }
      }

      if (item.type === 2 && isSupportedMobilePrimaryPath(normalizedPath)) {
        if (!allowedPathSet.has(normalizedPath)) {
          allowedPathSet.add(normalizedPath);
          allowedPaths.push(normalizedPath);
        }

        const { hideMenu } = getMenuMeta(item);
        if (!hideMenu && !visiblePathSet.has(normalizedPath)) {
          visiblePathSet.add(normalizedPath);
          menuPath.push(normalizedPath);
          tabBarMenus.push(buildTabBarMenuItem(item, normalizedPath));
        }
      }

      if (item.children?.length) {
        walk(sortMenuTree(item.children));
      }
    });
  };

  walk(activeMenuTree);

  return {
    activeMenuTree,
    allowAllPaths,
    allowedPaths,
    defaultEntryPath: menuPath[0] || DEFAULT_MOBILE_ENTRY_PATH,
    menuPath,
    tabBarMenus,
  };
}
