import { useEffect } from "react";
import { useChatStore } from "@/lib/chat-store";

export function ChatHydration() {
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve(useChatStore.persist.rehydrate()).then(() => {
      if (!cancelled) useChatStore.getState().setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
