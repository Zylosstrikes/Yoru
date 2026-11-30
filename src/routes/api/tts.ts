import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { speakable } from "@/lib/voice";

const TtsRequest = z.object({
  text: z.string().min(1).max(1200),
  voiceId: z.string().min(2).max(24).optional(),
});

export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env.XAI_API_KEY?.trim();
        if (!apiKey) {
          return Response.json({ error: "Voice is unavailable right now." }, { status: 503 });
        }

        let json: unknown;
        try {
          json = await request.json();
        } catch {
          return Response.json({ error: "Invalid request." }, { status: 400 });
        }

        const parsed = TtsRequest.safeParse(json);
        if (!parsed.success) {
          return Response.json({ error: "Invalid request." }, { status: 400 });
        }

        const text = speakable(parsed.data.text);
        if (!text) {
          return Response.json({ error: "Nothing to say." }, { status: 400 });
        }

        const upstream = await fetch("https://api.x.ai/v1/tts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            text,
            language: "en",
            voice_id: parsed.data.voiceId ?? "eve",
            output_format: { codec: "mp3", sample_rate: 24000, bit_rate: 128000 },
          }),
        });

        if (!upstream.ok || !upstream.body) {
          return Response.json({ error: "Couldn't get a voice just then." }, { status: 502 });
        }

        return new Response(upstream.body, {
          headers: {
            "Content-Type": upstream.headers.get("content-type") ?? "audio/mpeg",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
