"use client";

import { useEffect } from "react";

/**
 * Catalyst static hosting serves 404.html for extensionless paths (/app/case)
 * and bare directories (/app). This page turns those 404s into client-side
 * redirects to the real static file, preserving query strings.
 */
export default function NotFound() {
  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    const path = window.location.pathname.replace(base, "").replace(/\/+$/, "");
    const known = ["/case", "/search", "/graph", "/map"];
    const target = known.includes(path)
      ? `${base}${path}.html${window.location.search}`
      : `${base}/index.html`;
    window.location.replace(target);
  }, []);
  return (
    <div className="flex h-[60vh] items-center justify-center text-sm text-[var(--ink-muted)]">
      Redirecting…
    </div>
  );
}
