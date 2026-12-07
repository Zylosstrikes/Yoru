import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ChatMedia = {
  kind: "clip" | "movie" | "song";
  title: string;
  lines?: string[];
  scenes?: { caption: string }[];
  mood?: "night" | "pulse" | "rain" | "warm";
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageUrl?: string;
  voice?: boolean;
  speakerId?: string;
  media?: ChatMedia;
};

type ChatState = {
  hydrated: boolean;
  threads: Record<string, ChatMessage[]>;
  touched: Record<string, number>;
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
  cutAt: (characterId: string, messageId: string) => void;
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
      touched: {},
      setHydrated: (value) => set({ hydrated: value }),
      ensureThread: (characterId, greeting) => {
        const existing = get().threads[characterId];
        if (existing && existing.length > 0) {
          const first = existing[0];
          if (first?.id === "greeting" && first.content !== greeting) {
            set({
              threads: {
                ...get().threads,
                [characterId]: [{ ...first, content: greeting }, ...existing.slice(1)],
              },
            });
          }
          return;
        }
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
          touched: {
            ...get().touched,
            [characterId]: Date.now(),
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
      cutAt: (characterId, messageId) => {
        const current = get().threads[characterId] ?? [];
        const index = current.findIndex((m) => m.id === messageId);
        if (index <= 0) return;
        set({
          threads: {
            ...get().threads,
            [characterId]: current.slice(0, index),
          },
        });
      },
    }),
    {
      name: "yoru-threads-v1",
      skipHydration: true,
      partialize: (state) => ({ threads: state.threads, touched: state.touched }),
      merge: (persisted, current) => {
        const saved = persisted as { threads?: ChatState["threads"]; touched?: ChatState["touched"] } | undefined;
        return {
          ...current,
          threads: saved?.threads ?? current.threads,
          touched: saved?.touched ?? current.touched,
        };
      },
    },
  ),
);
