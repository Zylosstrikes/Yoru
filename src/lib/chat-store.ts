import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageUrl?: string;
};

type ChatState = {
  hydrated: boolean;
  threads: Record<string, ChatMessage[]>;
  setHydrated: (value: boolean) => void;
  ensureThread: (characterId: string, greeting: string) => void;
  append: (characterId: string, message: ChatMessage) => void;
  setAssistantContent: (characterId: string, messageId: string, content: string) => void;
  setAssistantImage: (
    characterId: string,
    messageId: string,
    imageUrl: string,
    content: string,
  ) => void;
  clearThread: (characterId: string, greeting: string) => void;
};

function greetingMessage(greeting: string): ChatMessage {
  return {
    id: "greeting",
    role: "assistant",
    content: greeting,
  };
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      threads: {},
      setHydrated: (value) => set({ hydrated: value }),
      ensureThread: (characterId, greeting) => {
        const existing = get().threads[characterId];
        if (existing && existing.length > 0) return;
        set({
          threads: {
            ...get().threads,
            [characterId]: [greetingMessage(greeting)],
          },
        });
      },
      append: (characterId, message) => {
        const current = get().threads[characterId] ?? [];
        set({
          threads: {
            ...get().threads,
            [characterId]: [...current, message],
          },
        });
      },
      setAssistantContent: (characterId, messageId, content) => {
        const current = get().threads[characterId] ?? [];
        set({
          threads: {
            ...get().threads,
            [characterId]: current.map((m) =>
              m.id === messageId ? { ...m, content } : m,
            ),
          },
        });
      },
      setAssistantImage: (characterId, messageId, imageUrl, content) => {
        const current = get().threads[characterId] ?? [];
        set({
          threads: {
            ...get().threads,
            [characterId]: current.map((m) =>
              m.id === messageId ? { ...m, imageUrl, content } : m,
            ),
          },
        });
      },
      clearThread: (characterId, greeting) => {
        set({
          threads: {
            ...get().threads,
            [characterId]: [greetingMessage(greeting)],
          },
        });
      },
    }),
    {
      name: "yoru-threads-v1",
      skipHydration: true,
      partialize: (state) => ({ threads: state.threads }),
    },
  ),
);
