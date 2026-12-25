import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { freeTts } from "@/lib/free-media.server";
import { speakable } from "@/lib/voice";

const TtsRequest = z.object({
  text: z.string().min(1).max(1200),
  voiceId: z.string().min(2).max(24).optional(),
});

export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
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

        // Free voice: Gemini free-tier speech generation.
        const audio = await freeTts(text, parsed.data.voiceId);
        if (!audio) {
          return Response.json({ error: "Couldn't get a voice just then." }, { status: 502 });
        }

        return new Response(new Uint8Array(audio.data), {
          headers: {
            "Content-Type": audio.type,
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
