import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { freePicture, toDataUrl } from "@/lib/free-media.server";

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

        // Free portraits: FLUX.1-schnell on its free Hugging Face Space, then Pollinations.
        try {
          const pic = await freePicture(prompt, 512, 768);
          if (pic) return Response.json({ url: toDataUrl(pic) });
        } catch {
          /* local drawing fallback */
        }
        return Response.json({ error: "draw-local" }, { status: 503 });
      },
    },
  },
});
