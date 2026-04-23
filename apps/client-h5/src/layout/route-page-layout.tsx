import { Outlet, useMatches } from "react-router-dom";
import MobilePageLayout from "@/layout/mobile-page-layout";
import { getCurrentMobileLayoutConfig } from "@/router-config/layout-config";

export default function RoutePageLayout() {
  const matches = useMatches();
  const layoutConfig = getCurrentMobileLayoutConfig(matches);

  return (
    <MobilePageLayout config={layoutConfig}>
      <Outlet />
    </MobilePageLayout>
  );
}
