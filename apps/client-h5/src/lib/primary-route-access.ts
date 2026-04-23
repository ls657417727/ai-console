export const UNAUTHORIZED_ROUTE_PATH = "/401";

export function resolvePrimaryRouteRedirect(
  requiredPath: string,
  allowedPaths: string[],
) {
  return allowedPaths.includes(requiredPath) ? null : UNAUTHORIZED_ROUTE_PATH;
}
