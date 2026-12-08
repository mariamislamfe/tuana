"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { initPixels, trackPageView } from "@/lib/tracking";

/**
 * Storefront-only: loads the Meta / TikTok pixels saved in the dashboard
 * (after hydration, libraries fetched when the browser is idle) and sends a
 * page view on every route change. Renders nothing; no IDs = no tracking.
 */
export function TrackingPixels({ metaIds, tiktokIds }: { metaIds: string[]; tiktokIds: string[] }) {
  const pathname = usePathname();
  const enabled = metaIds.length > 0 || tiktokIds.length > 0;
  const key = `${metaIds.join(",")}|${tiktokIds.join(",")}`;

  useEffect(() => {
    if (enabled) initPixels(metaIds, tiktokIds);
    // `key` captures the ID lists.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key]);

  useEffect(() => {
    if (enabled) trackPageView();
  }, [enabled, pathname]);

  return null;
}
