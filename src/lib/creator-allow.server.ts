const CREATOR_EMAILS = new Set(["chinenyeumeh283@gmail.com"]);

export function isCreatorEmail(email: string | null | undefined) {
  return CREATOR_EMAILS.has((email ?? "").trim().toLowerCase());
}
