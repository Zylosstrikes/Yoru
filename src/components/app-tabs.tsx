import { Link, useRouterState } from "@tanstack/react-router";
import { Compass, MessageCircle, Plus, User } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/", label: "Discover", icon: Compass },
  { to: "/chats", label: "Chats", icon: MessageCircle },
  { to: "/create", label: "Create", icon: Plus },
  { to: "/me", label: "Me", icon: User },
] as const;

function pathOf(state: { location: { pathname: string } }) {
  return state.location.pathname;
}

export function AppTabs() {
  const pathname = useRouterState({ select: pathOf });

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-blush/25 bg-background/92 backdrop-blur-md">
      <div className="tv-tabs composer-pad mx-auto grid max-w-lg grid-cols-4 pt-1">
        {TABS.map((tab) => {
          const active =
            tab.to === "/"
              ? pathname === "/" || pathname === "/studio"
              : tab.to === "/chats"
                ? pathname === "/chats" || pathname === "/group" || pathname.startsWith("/g/")
                : pathname === tab.to || pathname.startsWith(`${tab.to}/`);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium",
                active ? "text-blush" : "text-muted",
              )}
            >
              {tab.to === "/create" ? (
                <span className="grid size-9 -mt-1 place-items-center rounded-full bg-blush text-blush-foreground">
                  <Icon className="size-5" />
                </span>
              ) : (
                <Icon className="size-5" />
              )}
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
