"use client";

import { useSyncExternalStore } from "react";

const yearFormat = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
});

function subscribeToPageVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

export function StudioCopyright({ initialYear }: { initialYear: string }) {
  const year = useSyncExternalStore(
    subscribeToPageVisibility,
    () => yearFormat.format(),
    () => initialYear,
  );

  return <small><a href="https://united-studio.com/">©&nbsp;{year}&nbsp;</a>ユナイテッドスタジオ株式会社</small>;
}
