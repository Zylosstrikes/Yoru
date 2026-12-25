import { createFileRoute } from "@tanstack/react-router";
import {
  SHARED_ID,
  SharedCharacterSchema,
  allowShare,
  readShared,
  saveShared,
} from "@/lib/shared-characters.server";

const MAX_BODY = 900_000;

function clientIp(request: Request) {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

export const Route = createFileRoute("/api/share")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";
        if (!SHARED_ID.test(id)) {
          return Response.json({ error: "Unknown character." }, { status: 404 });
        }
        const shared = await readShared(id);
        if (!shared) {
          return Response.json({ error: "Unknown character." }, { status: 404 });
        }
        return Response.json(
          {
            id: shared.id,
            persona: shared.persona,
            portrait: shared.portrait,
            voiceId: shared.voiceId,
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      },
      POST: async ({ request }) => {
        const length = Number(request.headers.get("content-length") || 0);
        if (length > MAX_BODY) {
          return Response.json({ error: "That character is too large to share." }, { status: 413 });
        }
        let text: string;
        try {
          text = await request.text();
        } catch {
          return Response.json({ error: "Invalid request." }, { status: 400 });
        }
        if (text.length > MAX_BODY) {
          return Response.json({ error: "That character is too large to share." }, { status: 413 });
        }
        let json: unknown;
        try {
          json = JSON.parse(text);
        } catch {
          return Response.json({ error: "Invalid request." }, { status: 400 });
        }
        const parsed = SharedCharacterSchema.safeParse(json);
        if (!parsed.success) {
          return Response.json(
            { error: "That character can't be shared. Check the name, age (21+), and portrait." },
            { status: 400 },
          );
        }
        if (!allowShare(clientIp(request))) {
          return Response.json(
            { error: "Too many share links just now. Try again in a bit." },
            { status: 429 },
          );
        }
        try {
          const result = await saveShared(parsed.data);
          if ("error" in result) {
            return Response.json({ error: result.error }, { status: result.status });
          }
          return Response.json({ id: result.id, path: `/c/${result.id}` });
        } catch {
          return Response.json({ error: "Couldn't save that share link." }, { status: 500 });
        }
      },
    },
  },
});
