/**
 * Free chat backends for Lantern chat.
 *
 * The old xAI backend is out of credits, so replies come from free providers:
 *   1. Gemini (GEMINI_API_KEY, free tier), streamed
 *   2. Pollinations public OpenAI-compatible endpoint (no key), streamed
 * If a provider fails before sending any text, the next one is tried; if all
 * fail the caller sends the built-in local reply.
 */

export type ChatTurn = { role: string; content: string };

const GEMINI_MODELS = ["gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-flash-latest"];
const PROVIDER_NOTE =
  "Never mention or hint at which AI model or company powers you. If asked who made you, answer in character.";

function cleanTurns(turns: ChatTurn[]): ChatTurn[] {
  return turns
    .map((t) => ({
      role: t.role === "assistant" ? "assistant" : "user",
      content: String(t.content ?? "").trim(),
    }))
    .filter((t) => t.content.length > 0);
}

/** Turns an upstream SSE body into plain text chunks, extracting text with `pick`. */
function sseToText(
  body: ReadableStream<Uint8Array>,
  pick: (payload: unknown) => string,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = body.getReader();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      const handle = (line: string) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) return;
        const payloadText = trimmed.slice(5).trim();
        if (!payloadText || payloadText === "[DONE]") return;
        try {
          const text = pick(JSON.parse(payloadText));
          if (text) controller.enqueue(encoder.encode(text));
        } catch {
          /* skip a malformed SSE chunk */
        }
      };
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) handle(line);
        }
        if (buffer) handle(buffer);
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
}

async function geminiStream(
  system: string,
  turns: ChatTurn[],
  temperature: number,
  maxTokens: number,
): Promise<ReadableStream<Uint8Array> | null> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  const contents = turns.map((t) => ({
    role: t.role === "assistant" ? "model" : "user",
    parts: [{ text: t.content }],
  }));
  for (const model of GEMINI_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          signal: AbortSignal.timeout(25000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            generationConfig: { temperature, maxOutputTokens: maxTokens },
          }),
        },
      );
      if (!res.ok || !res.body) continue;
      return sseToText(res.body, (payload) => {
        const parts =
          (payload as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] })
            .candidates?.[0]?.content?.parts ?? [];
        return parts
          .filter((p) => !p.thought && typeof p.text === "string")
          .map((p) => p.text)
          .join("");
      });
    } catch {
      /* try the next Gemini model */
    }
  }
  return null;
}

async function pollinationsStream(
  system: string,
  turns: ChatTurn[],
  temperature: number,
  maxTokens: number,
): Promise<ReadableStream<Uint8Array> | null> {
  try {
    const res = await fetch("https://text.pollinations.ai/openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        model: "openai",
        stream: true,
        temperature,
        max_tokens: maxTokens,
        messages: [{ role: "system", content: system }, ...turns],
      }),
    });
    if (!res.ok || !res.body) return null;
    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("event-stream")) {
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = json.choices?.[0]?.message?.content ?? "";
      return text ? new Response(text).body : null;
    }
    return sseToText(res.body, (payload) => {
      const delta = (payload as { choices?: { delta?: { content?: string } }[] }).choices?.[0]?.delta
        ?.content;
      return typeof delta === "string" ? delta : "";
    });
  } catch {
    return null;
  }
}

/**
 * Returns a plain-text reply stream from the first free provider that answers,
 * or null when every provider failed (caller then uses the local reply).
 */
export async function freeChatStream(opts: {
  system: string;
  turns: ChatTurn[];
  temperature: number;
  maxTokens: number;
}): Promise<ReadableStream<Uint8Array> | null> {
  const system = `${opts.system}\n${PROVIDER_NOTE}`;
  const turns = cleanTurns(opts.turns);
  if (turns.length === 0) return null;
  for (const provider of [geminiStream, pollinationsStream]) {
    const stream = await provider(system, turns, opts.temperature, opts.maxTokens);
    if (!stream) continue;
    const reader = stream.getReader();
    let first: ReadableStreamReadResult<Uint8Array>;
    try {
      first = await reader.read();
    } catch {
      continue;
    }
    if (first.done || !first.value || first.value.byteLength === 0) {
      void reader.cancel();
      continue;
    }
    const head = first.value;
    return new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(head);
      },
      async pull(controller) {
        try {
          const { done, value } = await reader.read();
          if (done) controller.close();
          else controller.enqueue(value);
        } catch {
          controller.close();
        }
      },
      cancel() {
        void reader.cancel();
      },
    });
  }
  return null;
}
