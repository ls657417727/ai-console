import { describe, expect, it } from "vitest";

import {
  UNAUTHORIZED_ROUTE_PATH,
  resolvePrimaryRouteRedirect,
} from "@/lib/primary-route-access";

describe("resolvePrimaryRouteRedirect", () => {
  it("allows primary routes that exist in allowedPaths", () => {
    expect(
      resolvePrimaryRouteRedirect("/app/agent", [
        "/app/workspace",
        "/app/agent",
      ]),
    ).toBeNull();
  });

  it("redirects disabled primary routes to 401", () => {
    expect(resolvePrimaryRouteRedirect("/app/knowledge", ["/app/workspace"])).toBe(
      UNAUTHORIZED_ROUTE_PATH,
    );
  });
});
