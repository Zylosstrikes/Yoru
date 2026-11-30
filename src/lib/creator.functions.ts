import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { getSql } from "@/lib/db";

export const claimCreator = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const { isCreatorEmail } = await import("./creator-allow.server");
    const sql = await getSql();
    const me = await sql<{ email: string | null }>`
      select email from "user" where id = ${context.userId}
    `;
    if (!isCreatorEmail(me[0]?.email)) return { admin: false };
    await sql`
      insert into creator_admin (id, user_id) values ('house', ${context.userId})
      on conflict (id) do update set user_id = ${context.userId}, claimed_at = now()
    `;
    return { admin: true };
  });
