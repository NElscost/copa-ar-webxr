"use client";

import { useEffect } from "react";

export function AnalyticsTracker() {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const entries = [
        ...performance.getEntriesByType("navigation"),
        ...performance.getEntriesByType("resource"),
      ] as PerformanceResourceTiming[];
      const estimatedBytes = entries.reduce(
        (total, entry) => total + (entry.transferSize || entry.encodedBodySize || 0),
        0,
      );
      let referrerDomain = "";
      try {
        referrerDomain = document.referrer ? new URL(document.referrer).hostname : "";
      } catch {
        referrerDomain = "";
      }
      void fetch("/api/analytics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          path: window.location.pathname,
          browserLanguage: navigator.language,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          referrerDomain,
          estimatedBytes,
        }),
      });
    }, 1800);
    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
