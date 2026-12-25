import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { picturePrompt } from "@/lib/characters";
import { freePicture, toDataUrl } from "@/lib/free-media.server";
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
        const fallback = character.portrait ? { url: character.portrait, caption } : null;

        const hint = parsed.data.hint?.replace(/[\r\n]+/g, " ").trim();
        const prompt = picturePrompt(character, hint);

        // Free pictures: FLUX.1-schnell on its free Hugging Face Space, then Pollinations.
        try {
          const pic = await freePicture(prompt, 512, 768);
          if (pic) return Response.json({ url: toDataUrl(pic), caption });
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
