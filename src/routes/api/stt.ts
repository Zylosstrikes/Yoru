import { createFileRoute } from "@tanstack/react-router";

const MAX_BYTES = 2_500_000;

export const Route = createFileRoute("/api/stt")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env.XAI_API_KEY?.trim();
        if (!apiKey) {
          return Response.json({ error: "Voice is unavailable right now." }, { status: 503 });
        }

        let form: FormData;
        try {
          form = await request.formData();
        } catch {
          return Response.json({ error: "Invalid request." }, { status: 400 });
        }

        const file = form.get("file");
        if (!(file instanceof File) || file.size < 800) {
          return Response.json({ error: "I didn't catch that. Hold and talk again." }, { status: 400 });
        }
        if (file.size > MAX_BYTES) {
          return Response.json({ error: "That clip was too long." }, { status: 400 });
        }

        const outbound = new FormData();
        outbound.append("file", file, file.name || "talk.webm");

        const upstream = await fetch("https://api.x.ai/v1/stt", {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}` },
          body: outbound,
        });

        if (!upstream.ok) {
          return Response.json({ error: "Couldn't hear that. Try once more." }, { status: 502 });
        }

        const body = (await upstream.json()) as { text?: string; transcript?: string };
        const text = (body.text ?? body.transcript ?? "").trim();
        if (!text) {
          return Response.json({ error: "I didn't catch that. Hold and talk again." }, { status: 400 });
        }

        return Response.json({ text: text.slice(0, 1200) });
      },
    },
  },
});
