import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { ChatHydration } from "@/components/chat-hydration";
import { CreatorClaim } from "@/components/creator-claim";
import { NightAudioProvider } from "@/components/night-audio";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "sonner";
import appCss from "../styles.css?url";

const APP_NAME = "Lantern Yoru";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: APP_NAME },
      {
        name: "description",
        content: "Late conversations with original characters.",
      },
      { name: "application-name", content: APP_NAME },
      { name: "apple-mobile-web-app-title", content: APP_NAME },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "theme-color", content: "#0c0c0d" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Figtree:ital,wght@0,400;0,500;0,600;1,400&family=Instrument+Serif:ital@0;1&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icon-180.png" },
    ],
  }),
  component: () => (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "(function(){function fix(){var links=document.querySelectorAll('link[rel=stylesheet]');for(var i=0;i<links.length;i++){var l=links[i];var href=l.getAttribute('href')||'';if(href.indexOf('/assets/styles-')===-1)continue;(function(link){fetch(link.href,{method:'HEAD'}).then(function(r){if(r.ok)return;var s=document.querySelector('script[src*=\"/assets/index-\"]');if(!s)return;return fetch(s.src).then(function(x){return x.text()}).then(function(t){var m=t.match(/\\/assets\\/styles-[A-Za-z0-9_-]+\\.css/);if(m)link.href=m[0];});}).catch(function(){});})(l);}document.querySelectorAll('link[rel=manifest][href*=\"__grok\"]').forEach(function(n){n.remove();});}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fix);else fix();})();" }} />
        <HeadContent />
      </head>
      <body className="bg-background text-foreground">
        <PreviewHostBridge />
        <AuthProvider>
          <TooltipProvider delayDuration={250}>
            <NightAudioProvider>
              <ChatHydration />
              <CreatorClaim />
              <Outlet />
              <Toaster
                theme="dark"
                position="top-center"
                toastOptions={{
                  className: "bg-card text-foreground border-border",
                }}
              />
            </NightAudioProvider>
          </TooltipProvider>
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  ),
});
