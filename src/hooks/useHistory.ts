"use client";

import { useSyncExternalStore } from "react";
import type { ArticleRecord } from "@/lib/types";
import { getRecord, loadHistory, subscribeHistory } from "@/lib/storage";

export function useHistory(): ArticleRecord[] {
  return useSyncExternalStore(subscribeHistory, loadHistory, () => []);
}

export function useRecord(id: string | undefined): ArticleRecord | undefined {
  return useSyncExternalStore(
    subscribeHistory,
    () => (id ? getRecord(id) : undefined),
    () => undefined
  );
}
