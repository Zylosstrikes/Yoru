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
          return Response.json(
            { error: "Portraits are unavailable right now." },
            { status: 503 },
          );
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
          `Cinematic character portrait of ${name}, a ${age}-year-old ${role}.`,
          `Look: ${look.replace(/[\r\n]+/g, " ")}.`,
          place,
          "Three-quarter view from the chest up.",
          "Painterly anime-adjacent illustration, muted ink and cream, mature adult facial features, mid-twenties or older, no text, no watermark, not chibi, not a teenager.",
        ].join(" ");

        try {
          const upstream = await fetch("https://api.x.ai/v1/images/generations", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            signal: AbortSignal.timeout(20000),
            body: JSON.stringify({
              model: "grok-imagine-image",
              prompt,
              n: 1,
              resolution: "1k",
              response_format: "url",
            }),
          });

          if (!upstream.ok) {
            return Response.json(
              { error: "Couldn't draw that portrait. Try again in a moment." },
              { status: 502 },
            );
          }

          const body = (await upstream.json()) as { data?: { url?: string }[] };
          const url = body.data?.[0]?.url;
          if (!url) {
            return Response.json(
              { error: "Couldn't draw that portrait. Try again in a moment." },
              { status: 502 },
            );
          }

          return Response.json({ url });
        } catch {
          return Response.json(
            { error: "Couldn't draw that portrait. Try again in a moment." },
            { status: 502 },
          );
        }
      },
    },
  },
});
