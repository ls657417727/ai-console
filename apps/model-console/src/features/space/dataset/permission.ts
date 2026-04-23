export const BUILTIN_CREATE_PERMISSION = "space:builtin:create";
export const BUILTIN_EDIT_PERMISSION = "space:builtin:edit";

const normalizePermissionCodes = (permissionValues?: string[]) => {
  const result: string[] = [];
  (permissionValues || []).forEach((item) => {
    if (typeof item !== "string") return;
    const cleaned = item.replaceAll(" ", "").trim();
    if (!cleaned) return;
    if (cleaned.includes(";")) {
      cleaned
        .split(";")
        .map((code) => code.trim())
        .filter(Boolean)
        .forEach((code) => result.push(code));
      return;
    }
    result.push(cleaned);
  });
  return result;
};

export const resolveRouteButtonPermissions = (
  buttonPermissions: Record<string, string[]>,
  pathname: string,
  fallbackParentPath = "/space/dataset"
) => {
  const currentPermissions = normalizePermissionCodes(buttonPermissions?.[pathname]);
  if (currentPermissions.length > 0) {
    return currentPermissions;
  }

  if (fallbackParentPath && fallbackParentPath !== pathname) {
    const fallbackPermissions = normalizePermissionCodes(
      buttonPermissions?.[fallbackParentPath]
    );
    if (fallbackPermissions.length > 0) {
      return fallbackPermissions;
    }
  }

  const pathSegments = pathname.split("/").filter(Boolean);
  while (pathSegments.length > 1) {
    pathSegments.pop();
    const parentPath = `/${pathSegments.join("/")}`;
    const parentPermissions = normalizePermissionCodes(buttonPermissions?.[parentPath]);
    if (parentPermissions.length > 0) {
      return parentPermissions;
    }
  }

  return [];
};
