import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { picturePrompt } from "@/lib/characters";
import { normalizePersona, resolveCharacter } from "@/lib/persona";

const PictureRequest = z.object({
  characterId: z.string().min(1).max(80),
  hint: z.string().max(200).optional(),
  persona: z.unknown().optional(),
  portrait: z.string().max(400000).optional(),
});

export const Route = createFileRoute("/api/picture")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let json: unknown;
        try {
          json = await request.json();
        } catch {
          return Response.json({ error: "Invalid request." }, { status: 400 });
        }

        const parsed = PictureRequest.safeParse(json);
        if (!parsed.success) {
          return Response.json({ error: "Invalid request." }, { status: 400 });
        }

        const character = resolveCharacter(
          parsed.data.characterId,
          normalizePersona(parsed.data.persona),
          parsed.data.portrait ?? "",
        );
        if (!character) {
          return Response.json({ error: "Unknown character." }, { status: 404 });
        }

        const caption = character.photoLine ?? "This is where I am tonight.";
        const fallback = character.portrait
          ? { url: character.portrait, caption }
          : null;

        const apiKey = process.env.XAI_API_KEY?.trim();
        if (!apiKey) {
          if (fallback) return Response.json(fallback);
          return Response.json({ error: "Pictures are unavailable right now." }, { status: 503 });
        }

        const hint = parsed.data.hint?.replace(/[\r\n]+/g, " ").trim();
        const prompt = picturePrompt(character, hint);

        try {
          const upstream = await fetch("https://api.x.ai/v1/images/generations", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            signal: AbortSignal.timeout(14000),
            body: JSON.stringify({
              model: "grok-imagine-image",
              prompt,
              n: 1,
              aspect_ratio: "2:3",
              resolution: "1k",
              response_format: "url",
            }),
          });

          if (upstream.ok) {
            const body = (await upstream.json()) as {
              data?: { url?: string }[];
            };
            const url = body.data?.[0]?.url;
            if (url) {
              return Response.json({ url, caption });
            }
          }
        } catch {
          /* portrait fallback */
        }

        if (fallback) return Response.json(fallback);
        return Response.json(
          { error: "Couldn't take that picture. Try again in a moment." },
          { status: 502 },
        );
      },
    },
  },
});
