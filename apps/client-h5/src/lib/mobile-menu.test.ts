import { describe, expect, it } from "vitest";
import type { SysMenuTreeVO } from "@/servers";

import {
  DEFAULT_MOBILE_ENTRY_PATH,
  deriveMobileMenuState,
} from "@/lib/mobile-menu";

type MenuInput = {
  children?: MenuInput[];
  code?: string;
  ext?: string;
  id?: string;
  linkUrl?: string;
  name?: string;
  parentId?: string;
  sort?: number;
  type?: number;
};

function createMenu(overrides: MenuInput = {}): SysMenuTreeVO {
  return {
    children: overrides.children?.map(
      (child): SysMenuTreeVO => createMenu(child),
    ),
    code: overrides.code,
    ext: overrides.ext,
    id: overrides.id ?? crypto.randomUUID(),
    linkUrl: overrides.linkUrl,
    name: overrides.name,
    parentId: overrides.parentId ?? "0",
    sort: overrides.sort ?? 0,
    type: overrides.type ?? 1,
  } satisfies SysMenuTreeVO;
}

describe("deriveMobileMenuState", () => {
  it("extracts ai-client-h5 subtree and keeps sort order", () => {
    const state = deriveMobileMenuState([
      createMenu({
        children: [
          createMenu({
            id: "agent",
            linkUrl: "/app/agent",
            name: "Agent",
            parentId: "h5-root",
            sort: 2,
            type: 2,
          }),
          createMenu({
            id: "workspace",
            linkUrl: "/app/workspace",
            name: "Workspace",
            parentId: "h5-root",
            sort: 1,
            type: 2,
          }),
        ],
        code: "ai-client-h5",
        id: "h5-root",
        name: "H5",
        sort: 1,
      }),
      createMenu({
        children: [
          createMenu({
            id: "pc-workspace",
            linkUrl: "/workspace",
            name: "PC Workspace",
            parentId: "pc-root",
            sort: 1,
            type: 2,
          }),
        ],
        code: "ai-client-pc",
        id: "pc-root",
        name: "PC",
        sort: 2,
      }),
    ]);

    expect(state.activeMenuTree).toHaveLength(1);
    expect(state.activeMenuTree[0]?.code).toBe("ai-client-h5");
    expect(state.menuPath).toEqual(["/app/workspace", "/app/agent"]);
    expect(state.tabBarMenus.map((item) => item.to)).toEqual([
      "/app/workspace",
      "/app/agent",
    ]);
    expect(state.defaultEntryPath).toBe("/app/workspace");
  });

  it("keeps hidden primary routes in allowedPaths but not tab bar", () => {
    const state = deriveMobileMenuState([
      createMenu({
        children: [
          createMenu({
            ext: JSON.stringify({ hideMenu: true }),
            id: "workspace",
            linkUrl: "/app/workspace",
            name: "Workspace",
            parentId: "h5-root",
            sort: 1,
            type: 2,
          }),
          createMenu({
            id: "agent",
            linkUrl: "/app/agent",
            name: "Agent",
            parentId: "h5-root",
            sort: 2,
            type: 2,
          }),
        ],
        code: "ai-client-h5",
        id: "h5-root",
        name: "H5",
      }),
    ]);

    expect(state.allowedPaths).toEqual(["/app/workspace", "/app/agent"]);
    expect(state.menuPath).toEqual(["/app/agent"]);
    expect(state.tabBarMenus.map((item) => item.to)).toEqual(["/app/agent"]);
    expect(state.defaultEntryPath).toBe("/app/agent");
  });

  it("ignores unsupported primary routes", () => {
    const state = deriveMobileMenuState([
      createMenu({
        children: [
          createMenu({
            id: "home",
            linkUrl: "/app/home",
            name: "Home",
            parentId: "h5-root",
            sort: 1,
            type: 2,
          }),
          createMenu({
            id: "my",
            linkUrl: "/app/my",
            name: "Mine",
            parentId: "h5-root",
            sort: 2,
            type: 2,
          }),
        ],
        code: "ai-client-h5",
        id: "h5-root",
        name: "H5",
      }),
    ]);

    expect(state.allowedPaths).toEqual(["/app/my"]);
    expect(state.menuPath).toEqual(["/app/my"]);
    expect(state.tabBarMenus.map((item) => item.key)).toEqual(["my"]);
  });

  it("falls back to /app/home when there is no visible supported tab", () => {
    const state = deriveMobileMenuState([
      createMenu({
        children: [
          createMenu({
            ext: JSON.stringify({ hideMenu: true }),
            id: "workspace",
            linkUrl: "/app/workspace",
            name: "Workspace",
            parentId: "h5-root",
            sort: 1,
            type: 2,
          }),
          createMenu({
            id: "home",
            linkUrl: "/app/home",
            name: "Home",
            parentId: "h5-root",
            sort: 2,
            type: 2,
          }),
        ],
        code: "ai-client-h5",
        id: "h5-root",
        name: "H5",
      }),
    ]);

    expect(state.allowedPaths).toEqual(["/app/workspace"]);
    expect(state.menuPath).toEqual([]);
    expect(state.tabBarMenus).toEqual([]);
    expect(state.defaultEntryPath).toBe(DEFAULT_MOBILE_ENTRY_PATH);
  });
});
