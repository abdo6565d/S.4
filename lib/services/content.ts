"use client";
import { useCallback, useEffect, useState } from "react";
import type { StoreShape } from "@/lib/types";
import { loadStore, subscribeStore } from "@/lib/store";

/**
 * النسخة الخفيفة: المحتوى (الكورسات، الأخبار، الأسعار) ثابت في الكود
 * من data/seed.ts و data/courses — مفيش database ولا Supabase.
 * تعديل المحتوى = تعديل ملفات البيانات وعمل push، والموقع يتحدث تلقائيًا.
 */
export async function fetchStore(): Promise<StoreShape> {
  return loadStore();
}

export function useStore() {
  const [store, setStore] = useState<StoreShape>(() => loadStore());
  const [ready, setReady] = useState(false);
  const refresh = useCallback(() => fetchStore().then((s) => { setStore(s); setReady(true); }), []);
  useEffect(() => {
    refresh();
    return subscribeStore(refresh);
  }, [refresh]);
  return { store, ready, demoMode: true, refresh };
}
