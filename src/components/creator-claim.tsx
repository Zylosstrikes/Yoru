import { useEffect } from "react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useCreatorStore } from "@/lib/creator-store";
import { claimCreator } from "@/lib/creator.functions";

export function CreatorClaim() {
  const { user, isPending } = useCurrentUserState();
  const setAdminId = useCreatorStore((s) => s.setAdminId);

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      setAdminId(null);
      return;
    }
    let cancelled = false;
    void claimCreator()
      .then((result) => {
        if (!cancelled) setAdminId(result.admin ? user.id : null);
      })
      .catch(() => {
        if (!cancelled) setAdminId(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isPending, setAdminId, user]);

  return null;
}
