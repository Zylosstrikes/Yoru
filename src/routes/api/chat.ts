import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { characterSystemPrompt } from "@/lib/characters";
import { freeChatStream } from "@/lib/free-chat.server";
import { localReply } from "@/lib/local-reply";
import { DEFAULT_MODEL, getChatModel, isChatModel, modelStyleLine } from "@/lib/models";
import { spokenLine, threadAllowsName } from "@/lib/name-hold";
import { normalizePersona, resolveCharacter } from "@/lib/persona";

const ChatMessage = z.object({
  role: z.string(),
  content: z.string().optional(),
});

const ChatRequest = z
  .object({
    characterId: z.string().min(1).max(80),
    persona: z.unknown().optional(),
    bondLevel: z.coerce.number().optional(),
    voice: z.boolean().optional(),
    model: z.string().optional(),
    memory: z.array(z.string().max(160)).max(8).optional(),
    scene: z.string().max(800).optional(),
    tone: z.string().max(20).optional(),
    reroll: z.string().max(500).optional(),
    continue: z.boolean().optional(),
    messages: z.array(ChatMessage).min(1).max(32),
  })
  .passthrough();

function peelOoc(content: string) {
  const match = content.match(/\(\s*ooc\s*:\s*([^)]{0,400})\)\s*$/i);
  if (!match || match.index == null) return { line: content, ooc: "" };
  const line = content.slice(0, match.index).trim();
  return { line: line || "Continue the scene.", ooc: match[1]?.trim() ?? "" };
}

function dialogueOnly(text: string) {
  return text
    .replace(/\*[^*\n]+\*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function textReply(text: string) {
  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function salvage(json: unknown) {
  if (!json || typeof json !== "object") return null;
  const raw = json as Record<string, unknown>;
  const characterId = typeof raw.characterId === "string" ? raw.characterId.trim() : "";
  const list = Array.isArray(raw.messages) ? raw.messages : [];
  const messages = list
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as { role?: unknown; content?: unknown };
      const role = row.role === "assistant" ? "assistant" : "user";
      const content = String(row.content ?? "").trim().slice(0, 1500);
      if (!content) return null;
      return { role: role as "user" | "assistant", content };
    })
    .filter((row): row is { role: "user" | "assistant"; content: string } => Boolean(row))
    .slice(-16);
  const last = messages.at(-1);
  if (!characterId || !last || last.role !== "user") return null;
  return {
    characterId,
    persona: raw.persona,
    bondLevel: Number(raw.bondLevel) || 1,
    voice: Boolean(raw.voice),
            model: typeof raw.model === "string" ? raw.model : undefined,
            memory: Array.isArray(raw.memory)
              ? raw.memory.filter((n): n is string => typeof n === "string").slice(0, 8)
              : [],
            scene: typeof raw.scene === "string" ? raw.scene.slice(0, 800) : undefined,
            tone: typeof raw.tone === "string" ? raw.tone.slice(0, 20) : undefined,
            reroll: typeof raw.reroll === "string" ? raw.reroll.slice(0, 500) : undefined,
            continue: Boolean(raw.continue),
            messages,
  };
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let json: unknown;
        try {
          json = await request.json();
        } catch {
          return Response.json({ error: "Couldn't read that. Try once more." }, { status: 400 });
        }

        const parsed = ChatRequest.safeParse(json);
        const data = parsed.success
          ? {
              characterId: parsed.data.characterId,
              persona: parsed.data.persona,
              bondLevel: parsed.data.bondLevel,
              voice: parsed.data.voice,
              model: parsed.data.model,
              memory: parsed.data.memory,
              scene: parsed.data.scene,
              tone: parsed.data.tone,
              reroll: parsed.data.reroll,
              continue: parsed.data.continue,
              messages: parsed.data.messages
                .map((m) => ({
                  role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
                  content: String(m.content ?? "").trim().slice(0, 1500),
                }))
                .filter((m) => m.content.length > 0)
                .slice(-16),
            }
          : salvage(json);

        if (!data || data.messages.length === 0) {
          return Response.json({ error: "Send a message first." }, { status: 400 });
        }

        const last = data.messages.at(-1);
        // Continue asks the character to add to its own last line, and a later
        // speaker in a group chat replies after another character's line, so
        // those two turns legitimately end on an assistant message.
        const groupTurn = typeof data.scene === "string" && data.scene.trim().startsWith("GROUP CHAT");
        const mayFollowAssistant = Boolean(data.continue) || groupTurn;
        if (!last || (last.role !== "user" && !mayFollowAssistant)) {
          return Response.json({ error: "Send a message first." }, { status: 400 });
        }

        const character = resolveCharacter(
          data.characterId,
          normalizePersona(data.persona),
        );
        if (!character) {
          return Response.json({ error: "Unknown character." }, { status: 404 });
        }

        const bondLevel = Math.min(10, Math.max(1, Math.round(Number(data.bondLevel) || 1)));
        const voice = Boolean(data.voice);
        const memory = Array.isArray(data.memory)
          ? data.memory.map((n) => String(n).slice(0, 160)).filter(Boolean).slice(0, 8)
          : [];
        const allowName = threadAllowsName(data.messages);
        const played = data.messages.map((m) => {
          if (m.role !== "user") return { ...m, ooc: "" };
          const peeled = peelOoc(m.content);
          return { ...m, content: peeled.line, ooc: peeled.ooc };
        });
        const director = played.filter((m) => m.ooc).at(-1)?.ooc ?? "";
        // Providers answer best when the last turn is from the user. When the
        // thread ends on a character line (Continue, or the next speaker in a
        // group chat), add a short user cue so the reply stays in character.
        const turns = played.map((m) => ({ role: m.role, content: m.content }));
        if (turns.at(-1)?.role === "assistant" && mayFollowAssistant) {
          turns.push({
            role: "user",
            content: data.continue
              ? "(Continue. Add one new short paragraph in character.)"
              : "(Your turn. Reply in character to the last line.)",
          });
        }
        const lastLine = played.at(-1)?.content ?? last.content;
        const rawFallback = localReply(character, lastLine, voice);
        const fallback = spokenLine(voice ? dialogueOnly(rawFallback) : rawFallback, character.name, allowName);
        const voiceLine = voice
          ? "This turn is spoken aloud. Dialogue only. No italics, no actions, no narration."
          : "";
        const oocLine = director
          ? `Director note for this turn only. Obey it inside the scene and never mention it: ${director}`
          : "";
        const toneLine =
          data.tone === "dramatic"
            ? "Tone: dramatic. Let the room and the pause matter. Still stop by the third short paragraph."
            : data.tone === "playful"
              ? "Tone: playful. Tease in this person's voice. No generic jokes."
              : data.tone === "deep"
                ? "Tone: thoughtful. One honest detail, then one real question."
                : "Tone: casual. Easy, like a text. One action, then the spoken line.";
        const rerollLine = data.reroll
          ? `Your previous reply was: ${data.reroll}. Write a different reply. Do not reuse its sentences.`
          : "";
        const continueLine = data.continue
          ? "Continue the scene from your last line. Add one new short paragraph. Do not repeat yourself."
          : "";
        const sceneLine =
          typeof data.scene === "string" && data.scene.trim()
            ? data.scene.trim()
            : "";
        const chosen = isChatModel(data.model) ? data.model : DEFAULT_MODEL;
        const styleLine = modelStyleLine(chosen);

        // Free providers (Gemini free tier, then Pollinations) with the local reply as last resort.
        const stream = await freeChatStream({
          system: [characterSystemPrompt(character, bondLevel, memory), styleLine, toneLine, voiceLine, oocLine, rerollLine, continueLine, sceneLine]
            .filter(Boolean)
            .join("\n"),
          turns,
          temperature: getChatModel(chosen).temp,
          maxTokens: voice ? 420 : 720,
        });
        if (!stream) return textReply(fallback);

        const encoder = new TextEncoder();
        const reader = stream.getReader();
        const guarded = new ReadableStream<Uint8Array>({
          async start(controller) {
            let sent = false;
            try {
              for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value && value.byteLength > 0) {
                  sent = true;
                  controller.enqueue(value);
                }
              }
            } catch {
              /* client aborted or upstream dropped */
            } finally {
              if (!sent) controller.enqueue(encoder.encode(fallback));
              controller.close();
            }
          },
          cancel() {
            void reader.cancel();
          },
        });
        return new Response(guarded, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
