import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { characterSystemPrompt } from "@/lib/characters";
import { PersonaSchema, resolveCharacter } from "@/lib/persona";

const ChatRequest = z.object({
  characterId: z.string().min(1).max(32),
  persona: PersonaSchema.optional(),
  bondLevel: z.number().int().min(1).max(10).optional(),
  voice: z.boolean().optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(1500),
      }),
    )
    .min(1)
    .max(16),
});

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env.XAI_API_KEY?.trim();
        if (!apiKey) {
          return Response.json(
            { error: "Conversations are unavailable right now." },
            { status: 503 },
          );
        }

        let json: unknown;
        try {
          json = await request.json();
        } catch {
          return Response.json({ error: "Invalid request." }, { status: 400 });
        }

        const parsed = ChatRequest.safeParse(json);
        if (!parsed.success) {
          return Response.json({ error: "Invalid request." }, { status: 400 });
        }

        const character = resolveCharacter(parsed.data.characterId, parsed.data.persona);
        if (!character) {
          return Response.json({ error: "Unknown character." }, { status: 404 });
        }

        const last = parsed.data.messages.at(-1);
        if (!last || last.role !== "user") {
          return Response.json({ error: "Send a message first." }, { status: 400 });
        }

        const bondLevel = parsed.data.bondLevel ?? 1;
        const voiceLine = parsed.data.voice
          ? "You are on a live voice call. Reply in 1–3 short spoken sentences. No lists, no narration."
          : "";

        const upstream = await fetch("https://api.x.ai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "grok-4.5",
            stream: true,
            temperature: 1,
            max_tokens: parsed.data.voice ? 180 : 480,
            messages: [
              {
                role: "system",
                content: [characterSystemPrompt(character, bondLevel), voiceLine]
                  .filter(Boolean)
                  .join("\n"),
              },
              ...parsed.data.messages.map((m) => ({
                role: m.role,
                content: m.content,
              })),
            ],
          }),
        });

        if (!upstream.ok || !upstream.body) {
          return Response.json(
            { error: "The line went quiet. Try again in a moment." },
            { status: 502 },
          );
        }

        const encoder = new TextEncoder();
        const decoder = new TextDecoder();
        const reader = upstream.body.getReader();

        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            let buffer = "";
            try {
              for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split("\n");
                buffer = lines.pop() ?? "";
                for (const line of lines) {
                  const trimmed = line.trim();
                  if (!trimmed.startsWith("data:")) continue;
                  const data = trimmed.slice(5).trim();
                  if (!data || data === "[DONE]") continue;
                  try {
                    const payload = JSON.parse(data) as {
                      choices?: { delta?: { content?: string } }[];
                    };
                    const token = payload.choices?.[0]?.delta?.content;
                    if (token) controller.enqueue(encoder.encode(token));
                  } catch {
                    /* skip a malformed SSE chunk */
                  }
                }
              }
            } catch {
              /* client aborted or upstream dropped */
            } finally {
              controller.close();
            }
          },
          cancel() {
            void reader.cancel();
          },
        });

        return new Response(stream, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
