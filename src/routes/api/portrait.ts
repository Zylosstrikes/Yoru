import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const PortraitRequest = z.object({
  name: z.string().min(2).max(40),
  age: z.number().int().min(21).max(80),
  role: z.string().min(2).max(40),
  look: z.string().min(4).max(220),
  setting: z.string().min(2).max(80).optional(),
});

export const Route = createFileRoute("/api/portrait")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env.XAI_API_KEY?.trim();
        if (!apiKey) {
          return Response.json({ error: "draw-local" }, { status: 503 });
        }

        let json: unknown;
        try {
          json = await request.json();
        } catch {
          return Response.json({ error: "Invalid request." }, { status: 400 });
        }

        const parsed = PortraitRequest.safeParse(json);
        if (!parsed.success) {
          return Response.json({ error: "Invalid request." }, { status: 400 });
        }

        const { name, age, role, look, setting } = parsed.data;
        const place = setting ? ` Place: ${setting.replace(/[\r\n]+/g, " ")}.` : "";
        const prompt = [
          `Cinematic vertical character portrait of ${name}, a ${age}-year-old ${role}.`,
          `Look: ${look.replace(/[\r\n]+/g, " ")}.`,
          place,
          "Face is the subject: full face visible, both eyes, chest-up, looking into camera, adult mid-twenties or older.",
          "Talkie-style photorealistic AI companion portrait, cinematic night lighting, living skin texture, no text, no watermark, not anime, not a teenager.",
        ].join(" ");

        try {
          const upstream = await fetch("https://api.x.ai/v1/images/generations", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            signal: AbortSignal.timeout(28000),
            body: JSON.stringify({
              model: "grok-imagine-image",
              prompt,
              n: 1,
              aspect_ratio: "2:3",
              resolution: "1k",
              response_format: "b64_json",
            }),
          });

          if (!upstream.ok) {
            return Response.json({ error: "draw-local" }, { status: 503 });
          }

          const body = (await upstream.json()) as {
            data?: { url?: string; b64_json?: string }[];
          };
          const item = body.data?.[0];
          if (item?.b64_json) {
            return Response.json({ url: `data:image/jpeg;base64,${item.b64_json}` });
          }
          if (item?.url) {
            return Response.json({ url: item.url });
          }
          return Response.json({ error: "draw-local" }, { status: 503 });
        } catch {
          return Response.json({ error: "draw-local" }, { status: 503 });
        }
      },
    },
  },
});
