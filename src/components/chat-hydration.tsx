import { useEffect } from "react";
import { useBondStore } from "@/lib/bond-store";
import { useChatStore } from "@/lib/chat-store";
import { useClosetStore } from "@/lib/closet-store";
import { useCustomStore } from "@/lib/custom-store";
import { useFavStore } from "@/lib/fav-store";
import { useMemoryStore } from "@/lib/memory-store";
import { usePrefsStore } from "@/lib/prefs-store";
import { useSoulStore } from "@/lib/soul-store";
import { useWalletStore } from "@/lib/wallet-store";
import { useCreatorStore } from "@/lib/creator-store";

export function ChatHydration() {
  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      useChatStore.persist.rehydrate(),
      useCustomStore.persist.rehydrate(),
      useBondStore.persist.rehydrate(),
      usePrefsStore.persist.rehydrate(),
      useFavStore.persist.rehydrate(),
      useMemoryStore.persist.rehydrate(),
      useSoulStore.persist.rehydrate(),
      useClosetStore.persist.rehydrate(),
      useWalletStore.persist.rehydrate(),
      useCreatorStore.persist.rehydrate(),
    ]).then(() => {
      if (cancelled) return;
      useChatStore.getState().setHydrated(true);
      useCustomStore.getState().setHydrated(true);
      useBondStore.getState().setHydrated(true);
      usePrefsStore.getState().setHydrated(true);
      useFavStore.getState().setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}