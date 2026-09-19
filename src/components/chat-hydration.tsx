import { useEffect } from "react";
import { useBondStore } from "@/lib/bond-store";
import { useChatStore } from "@/lib/chat-store";
import { useCustomStore } from "@/lib/custom-store";

export function ChatHydration() {
  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      useChatStore.persist.rehydrate(),
      useCustomStore.persist.rehydrate(),
      useBondStore.persist.rehydrate(),
    ]).then(() => {
      if (cancelled) return;
      useChatStore.getState().setHydrated(true);
      useCustomStore.getState().setHydrated(true);
      useBondStore.getState().setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
