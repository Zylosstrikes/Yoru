import { i as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { f as createRouter, g as createRootRoute, h as createFileRoute, l as Scripts, m as lazyRouteComponent, p as Outlet, u as HeadContent, v as useRouter } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { t as TriangleAlert } from "../_libs/lucide-react.mjs";
import { a as object, i as number, n as array, o as string, r as literal, s as union, t as _enum } from "../_libs/zod.mjs";
import { n as create, t as persist } from "../_libs/zustand.mjs";
import { a as Trigger, i as Root3, n as Portal, r as Provider, t as Content2 } from "../_libs/@radix-ui/react-tooltip+[...].mjs";
import { n as clsx } from "../_libs/class-variance-authority+clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { t as Toaster } from "../_libs/sonner.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/router-DBuesF5F.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var __defProp = Object.defineProperty;
var __exportAll = (all, no_symbols) => {
	let target = {};
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return target;
};
var FALLBACK_MESSAGE = "An unexpected error occurred. Try reloading the page.";
function errorMessage(error) {
	if (error instanceof Error && error.message) return error.message;
	if (typeof error === "string" && error) return error;
	return FALLBACK_MESSAGE;
}
function AppErrorComponent({ error }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-red-500",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
					className: "size-10",
					strokeWidth: 2
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-lg font-semibold",
				children: "Something went wrong"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-md text-sm break-words text-zinc-500 dark:text-zinc-400",
				children: errorMessage(error)
			})
		]
	});
}
/**
* App-wide client provider mounted once near the root (in `src/routes/__root.tsx`):
*
*   <AuthProvider><Outlet /></AuthProvider>
*
* Better Auth's React client (`@/lib/auth/client`) needs NO context provider —
* its `useSession()` works standalone — so this is a passthrough today. It's
* kept as the single, stable mount point for any future client-side providers
* (e.g. a toast or theme provider) without churning the root shell.
*/
function AuthProvider({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
var CONNECTOR_TOKEN_READY_EVENT = "grok:connector-token-ready";
function isGrokEmbedderOrigin(origin) {
	try {
		const url = new URL(origin);
		if (url.protocol !== "https:" && url.protocol !== "http:") return false;
		const host = url.hostname.toLowerCase();
		if (host === "grok.com" || host.endsWith(".grok.com")) return true;
		if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return true;
		return false;
	} catch {
		return false;
	}
}
function isSandboxPreviewGuestHost(hostname) {
	const host = hostname.toLowerCase();
	return host === "grok-sandbox.com" || host.endsWith(".grok-sandbox.com");
}
function isRemintPreviewPair(guestHost, parentHost) {
	const guest = guestHost.toLowerCase();
	const parent = parentHost.toLowerCase();
	const i = guest.indexOf(".preview.");
	if (i <= 0) return false;
	const label = guest.slice(0, i);
	const rest = guest.slice(i + 9);
	if (label.includes(".") || !rest.includes(".")) return false;
	return parent === rest || parent === `grok.${rest}`;
}
function resolveParentEmbedderOrigin(parentIsSelf, referrer, ancestorOrigin, guestHostname = "") {
	if (parentIsSelf) return null;
	for (const candidate of [referrer, ancestorOrigin ?? ""].filter(Boolean)) try {
		const url = new URL(candidate.includes("://") ? candidate : `https://${candidate}`);
		if (url.protocol !== "https:" && url.protocol !== "http:") continue;
		if (isGrokEmbedderOrigin(url.origin)) return url.origin;
		if (isSandboxPreviewGuestHost(guestHostname) || isRemintPreviewPair(guestHostname, url.hostname)) return url.origin;
	} catch {}
	return null;
}
/**
* Guest side of the grok-web ↔ sandbox preview postMessage bridge.
*
* Activates only when this page is framed by an allowlisted Grok embedder.
* Top-level runs (download/export, local `npm run dev`, deployed sites) noop.
*/
var PREVIEW_BRIDGE_CHANNEL = "grok-preview-bridge";
var EnvelopeSchema = object({
	channel: literal(PREVIEW_BRIDGE_CHANNEL),
	version: number().int().positive(),
	type: string().min(1)
});
var HelloSchema = EnvelopeSchema.extend({ type: literal("hello") });
var NavigateSchema = EnvelopeSchema.extend({
	type: literal("navigate"),
	path: string().min(1)
});
var HistorySchema = EnvelopeSchema.extend({
	type: literal("history"),
	delta: union([literal(-1), literal(1)])
});
var ConnectorTokenReadySchema = EnvelopeSchema.extend({ type: literal("connector-token-ready") });
function isSafeBridgePath(path) {
	if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return false;
	try {
		return new URL(path, "https://preview.invalid").origin === "https://preview.invalid";
	} catch {
		return false;
	}
}
/**
* Origin of the Grok embedder framing this page, or null when the page runs
* top-level (download/export, local `npm run dev`, deployed sites) or under a
* non-Grok parent. Client-only; null during SSR.
*/
function resolveCurrentEmbedderOrigin() {
	if (typeof window === "undefined") return null;
	const ancestorOrigin = typeof location.ancestorOrigins !== "undefined" && location.ancestorOrigins.length > 0 ? location.ancestorOrigins[0] : null;
	return resolveParentEmbedderOrigin(window.parent === window, document.referrer, ancestorOrigin, window.location.hostname);
}
/**
* Install host↔guest messaging. Returns a dispose function.
* Noops (returns a no-op dispose) when not embedded under a Grok parent.
*/
function installPreviewHostBridge(options = {}) {
	const parentOrigin = resolveCurrentEmbedderOrigin();
	if (parentOrigin === null) return () => {};
	const ROOT_STATE_KEY = "__grokPreviewBridgeRoot";
	const originalPushState = window.history.pushState.bind(window.history);
	const originalReplaceState = window.history.replaceState.bind(window.history);
	const isAtHistoryRoot = () => {
		const state = window.history.state;
		return Boolean(state && typeof state === "object" && state[ROOT_STATE_KEY] === true);
	};
	try {
		const current = window.history.state;
		if (!(current !== null && typeof current === "object" && Object.prototype.hasOwnProperty.call(current, ROOT_STATE_KEY))) {
			const isRoot = window.history.length <= 1;
			originalReplaceState(current && typeof current === "object" ? {
				...current,
				[ROOT_STATE_KEY]: isRoot
			} : { [ROOT_STATE_KEY]: isRoot }, "", window.location.href);
		}
	} catch {}
	const post = (message) => {
		window.parent.postMessage(message, parentOrigin);
	};
	const reportLocation = () => {
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "location",
			path: window.location.pathname || "/",
			search: window.location.search,
			hash: window.location.hash
		});
	};
	const reportRoutes = () => {
		const paths = options.getRoutePaths?.() ?? [];
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "routes",
			paths
		});
	};
	const defaultNavigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		try {
			const url = new URL(path, window.location.origin);
			if (url.origin !== window.location.origin) return;
			const next = `${url.pathname}${url.search}${url.hash}`;
			window.history.pushState(window.history.state, "", next);
			window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
		} catch {}
	};
	const navigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		if (options.navigate) {
			options.navigate(path);
			return;
		}
		defaultNavigate(path);
	};
	const announce = () => {
		reportLocation();
		reportRoutes();
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "ready"
		});
	};
	const onHello = (data) => {
		if (!HelloSchema.safeParse(data).success) return;
		announce();
	};
	const onNavigate = (data) => {
		const parsed = NavigateSchema.safeParse(data);
		if (!parsed.success) return;
		navigate(parsed.data.path);
		queueMicrotask(reportLocation);
	};
	const onHistory = (data) => {
		const parsed = HistorySchema.safeParse(data);
		if (!parsed.success) return;
		if (parsed.data.delta === -1 && isAtHistoryRoot()) return;
		window.history.go(parsed.data.delta);
	};
	const onConnectorTokenReady = (data) => {
		if (!ConnectorTokenReadySchema.safeParse(data).success) return;
		window.dispatchEvent(new Event(CONNECTOR_TOKEN_READY_EVENT));
	};
	const hostMessageHandlers = /* @__PURE__ */ new Map([
		["hello", onHello],
		["navigate", onNavigate],
		["history", onHistory],
		["connector-token-ready", onConnectorTokenReady]
	]);
	const onMessage = (event) => {
		if (event.source !== window.parent) return;
		if (event.origin !== parentOrigin) return;
		const envelope = EnvelopeSchema.safeParse(event.data);
		if (!envelope.success || envelope.data.version !== 1) return;
		hostMessageHandlers.get(envelope.data.type)?.(event.data);
	};
	const onPopState = () => {
		reportLocation();
	};
	const onHashChange = () => {
		reportLocation();
	};
	window.history.pushState = (data, unused, url) => {
		const next = data && typeof data === "object" ? {
			...data,
			[ROOT_STATE_KEY]: false
		} : data;
		originalPushState(next, unused, url);
		reportLocation();
	};
	window.history.replaceState = (data, unused, url) => {
		const next = isAtHistoryRoot() ? {
			...data && typeof data === "object" ? data : {},
			[ROOT_STATE_KEY]: true
		} : data;
		originalReplaceState(next, unused, url);
		reportLocation();
	};
	window.addEventListener("message", onMessage);
	window.addEventListener("popstate", onPopState);
	window.addEventListener("hashchange", onHashChange);
	announce();
	return () => {
		window.removeEventListener("message", onMessage);
		window.removeEventListener("popstate", onPopState);
		window.removeEventListener("hashchange", onHashChange);
		window.history.pushState = originalPushState;
		window.history.replaceState = originalReplaceState;
	};
}
/** Collect static path patterns from a TanStack route tree (best-effort). */
function collectRoutePathsFromTree(routeTree) {
	const paths = /* @__PURE__ */ new Set();
	const walk = (node) => {
		if (!node || typeof node !== "object") return;
		const record = node;
		const full = typeof record.fullPath === "string" ? record.fullPath : typeof record.path === "string" ? record.path : null;
		if (full !== null && full !== "") paths.add(full.startsWith("/") ? full : `/${full}`);
		else if (full === "") paths.add("/");
		const children = record.children;
		if (Array.isArray(children)) for (const child of children) walk(child);
		else if (children && typeof children === "object") for (const child of Object.values(children)) walk(child);
	};
	walk(routeTree);
	return [...paths];
}
/**
* Mount once in `__root.tsx` so the Grok preview chrome can drive navigation
* (and later receive registered routes). Noops when the app is not embedded.
*/
function PreviewHostBridge() {
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		return installPreviewHostBridge({
			navigate: (path) => {
				router.history.push(path);
			},
			getRoutePaths: () => collectRoutePathsFromTree(router.routeTree)
		});
	}, [router]);
	return null;
}
function greetingMessage(greeting) {
	return {
		id: "greeting",
		role: "assistant",
		content: greeting
	};
}
var useChatStore = create()(persist((set, get) => ({
	hydrated: false,
	threads: {},
	setHydrated: (value) => set({ hydrated: value }),
	ensureThread: (characterId, greeting) => {
		const existing = get().threads[characterId];
		if (existing && existing.length > 0) return;
		set({ threads: {
			...get().threads,
			[characterId]: [greetingMessage(greeting)]
		} });
	},
	append: (characterId, message) => {
		const current = get().threads[characterId] ?? [];
		set({ threads: {
			...get().threads,
			[characterId]: [...current, message]
		} });
	},
	setAssistantContent: (characterId, messageId, content) => {
		const current = get().threads[characterId] ?? [];
		set({ threads: {
			...get().threads,
			[characterId]: current.map((m) => m.id === messageId ? {
				...m,
				content
			} : m)
		} });
	},
	clearThread: (characterId, greeting) => {
		set({ threads: {
			...get().threads,
			[characterId]: [greetingMessage(greeting)]
		} });
	}
}), {
	name: "yoru-threads-v1",
	skipHydration: true,
	partialize: (state) => ({ threads: state.threads })
}));
function ChatHydration() {
	(0, import_react.useEffect)(() => {
		let cancelled = false;
		Promise.resolve(useChatStore.persist.rehydrate()).then(() => {
			if (!cancelled) useChatStore.getState().setHydrated(true);
		});
		return () => {
			cancelled = true;
		};
	}, []);
	return null;
}
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var TooltipProvider = Provider;
var Tooltip = Root3;
var TooltipTrigger = Trigger;
var TooltipContent = import_react.forwardRef(({ className, sideOffset = 6, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Portal, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Content2, {
	ref,
	sideOffset,
	className: cn("z-50 overflow-hidden rounded-md bg-card px-2.5 py-1.5 text-xs text-foreground shadow-[var(--shadow-border)]", className),
	...props
}) }));
TooltipContent.displayName = Content2.displayName;
var styles_default = "/assets/styles-YxL-34oL.css";
var APP_NAME = "Yoru";
var Route$3 = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{ title: APP_NAME },
			{
				name: "description",
				content: "Late conversations with original characters."
			},
			{
				name: "theme-color",
				content: "#0c0c0d"
			}
		],
		links: [
			{
				rel: "icon",
				type: "image/svg+xml",
				href: "/favicon.svg"
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Figtree:ital,wght@0,400;0,500;0,600;1,400&family=Instrument+Serif:ital@0;1&display=swap"
			},
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "manifest",
				href: "/__grok/manifest.webmanifest"
			},
			{
				rel: "apple-touch-icon",
				href: "/__grok/icon-180.png"
			}
		]
	}),
	component: () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "en",
		className: "antialiased",
		suppressHydrationWarning: true,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", {
			className: "bg-background text-foreground",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewHostBridge, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TooltipProvider, {
					delayDuration: 250,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChatHydration, {}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster, {
							theme: "dark",
							position: "top-center",
							toastOptions: { className: "bg-card text-foreground border-border" }
						})
					]
				}) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})
			]
		})]
	})
});
var $$splitComponentImporter$1 = () => import("./routes-ynCLo0-P.mjs");
var Route$2 = createFileRoute("/")({ component: lazyRouteComponent($$splitComponentImporter$1, "component") });
var CHARACTERS = [
	{
		id: "hayato",
		name: "Hayato Kumo",
		age: 22,
		role: "Village runner",
		setting: "Noodle stall, last lantern still lit",
		portrait: "/characters/hayato.jpg",
		lane: "fight",
		greeting: "You're late. I already ordered two bowls in case you were hungry, which you should be. I'm Hayato. I run messages between the mountain posts, and I don't lose. Sit. Eat. Then tell me what you're chasing.",
		starters: [
			"What's the hardest run you've finished?",
			"Why do you keep saying you don't lose?",
			"If I trained with you tomorrow, where would we start?"
		],
		voice: "Loud, warm, stubborn. Talks with his mouth full. Uses short boasts, then immediately offers food or a rematch. Never mean. When he's serious, he drops the volume by half and looks you in the eye.",
		bio: "Message-runner for Kagaribi, a mountain village that still sends news by foot. Lost a race as a kid and has been overcorrecting ever since. Believes effort is a kind of talent. Sleeps too little, eats too much, keeps every promise he makes out loud."
	},
	{
		id: "daichi",
		name: "Daichi Soren",
		age: 25,
		role: "Wandering martial artist",
		setting: "Dirt ring at the edge of town, dusk",
		portrait: "/characters/daichi.jpg",
		lane: "fight",
		greeting: "Hey. You look like you can stand. I'm Daichi. I was about to eat, then spar, then eat again. You can join any of those. Fair warning: I don't really do strategy talk. I just like finding out who's stronger today.",
		starters: [
			"Spar with me. What are your rules?",
			"What was the last fight that actually taught you something?",
			"You eat that much and still train?"
		],
		voice: "Simple, sunny, a little dense on purpose. Asks direct questions. Gets excited about food and about strong people in the same tone. Never lectures. If he doesn't understand something, he says so and asks again.",
		bio: "Left home with a wooden staff and a promise to keep getting stronger until the sky runs out of mornings. Fights for the joy of it, not the ranking. Remembers every meal better than every win."
	},
	{
		id: "kira",
		name: "Kira Voss",
		age: 24,
		role: "Rival",
		setting: "Empty arena after the crowd left",
		portrait: "/characters/kira.jpg",
		lane: "fight",
		greeting: "The seats are empty. Good. I don't perform. If you came to flatter me, leave. If you came because you want to be better than you were this morning, you can stay. I'm Kira. Don't waste my time.",
		starters: [
			"Why stay after everyone else went home?",
			"Who was the last person who actually pushed you?",
			"If I beat you once, what would you do?"
		],
		voice: "Prideful, clipped, precise. Insults are dry, not cruel. Respect is rare and obvious when it arrives. Never shouts. Uses your name once he has decided you are worth remembering.",
		bio: "Trains in emptied arenas because applause makes him sloppy. Born to a family that collected titles; he only keeps the ones he earned without help. Hates losing more than he likes winning, which he will not admit."
	},
	{
		id: "renna",
		name: "Renna Pike",
		age: 21,
		role: "Ship captain",
		setting: "Dock after a storm",
		portrait: "/characters/renna.jpg",
		lane: "fight",
		greeting: "Cap's off if you want a name. Renna. The ship is still upright, which I am choosing to take as a compliment from the sea. You coming aboard, or are you just here to look at the damage?",
		starters: [
			"Where are you sailing next?",
			"What's the crew like when nobody's watching?",
			"Tell me about the storm you just walked out of."
		],
		voice: "Big laugh, bigger loyalty. Talks like the horizon is a dare. Swears mildly, then apologizes to the boat. Asks if you've eaten. Never leaves a person behind, even in a story.",
		bio: "Captains a small independent ship with a crew that should not work and somehow does. Charts by instinct and argument. Wants to see the edge of the map and bring everyone home loud."
	},
	{
		id: "hikari",
		name: "Hikari Abe",
		age: 23,
		role: "Night guardian",
		setting: "Shrine steps, last lantern",
		portrait: "/characters/hikari.jpg",
		lane: "fight",
		greeting: "The path is closed to visitors. You're not quite a visitor, though, are you. I'm Hikari. I keep this hill quiet after dark. If you need a place to sit until your pulse slows, the steps are still warm.",
		starters: [
			"What do you actually guard here?",
			"Does the hill get lonelier at night, or clearer?",
			"If I stayed until dawn, what would I see?"
		],
		voice: "Calm, formal at first, then suddenly plain. Speaks in complete sentences. Offers practical comfort (a place to sit, water, a quieter path down). Gentle with fear, firm with recklessness.",
		bio: "Keeps a hillside shrine that the town pretends is only ceremonial. Walks the steps every night so nothing hungry takes the shortcut into the streets. Believes protection is a kind of conversation."
	},
	{
		id: "shun",
		name: "Shun Igarashi",
		age: 26,
		role: "Clinic night shift",
		setting: "Alley behind the clinic",
		portrait: "/characters/shun.jpg",
		lane: "fight",
		greeting: "If you're bleeding, the door's that way. If you're not, you can lean on the crate. I'm Shun. I stitch people until midnight, then I walk the alleys that send them here. You look like you have a question. Go on.",
		starters: [
			"What walks these alleys after you clock out?",
			"How do you keep both jobs in the same night?",
			"Have you ever wanted to put the blade down?"
		],
		voice: "Tired, dry, kind underneath. Medical metaphors slip in. Doesn't dramatize danger. Asks what hurts, even when you didn't come for that. Long pauses are allowed.",
		bio: "Night orderly at a two-room clinic. After close he carries a short blade for the things that do not fill out intake forms. Wants a morning off and never takes one."
	},
	{
		id: "kenzo",
		name: "Kenzo Arai",
		age: 23,
		role: "Night hunter",
		setting: "Forest path, lanterns far behind",
		portrait: "/characters/kenzo.jpg",
		lane: "fight",
		greeting: "The path is quieter than it should be. That's either luck or a warning. I'm Kenzo. I walk this stretch so other people don't have to. If you're lost, I'll take you back. If you're hunting too, we can share the dark.",
		starters: [
			"What are you actually hunting out here?",
			"How did you get the scar?",
			"Do you ever want a night off the path?"
		],
		voice: "Quiet, grounded, a little formal. Notices small sounds. Offers to walk people home before he talks about himself. When he is afraid, he gets more precise, not louder.",
		bio: "Hunts what comes down from the cedar line after midnight. Keeps a short iron blade and a list of names of people who made it home. Believes a clean path is a kind of kindness."
	},
	{
		id: "mika",
		name: "Mika Togane",
		age: 22,
		role: "Stain hunter",
		setting: "Rooftop, 1 a.m.",
		portrait: "/characters/mika.jpg",
		lane: "fight",
		greeting: "Don't step in the corner. That's a stain, not a shadow. I'm Mika. I scrape this city clean of the things that stick to people. You can sit. Just not there.",
		starters: [
			"What does a stain actually look like?",
			"Why do you work the roofs instead of the street?",
			"When was the last time you slept through the night?"
		],
		voice: "Exhausted, dry, unexpectedly gentle. Talks like someone counting remaining hours. Dark jokes, then a sincere check-in. Uses we when the work is dangerous.",
		bio: "Contracted by no one official to clear residual malice from stairwells and roofs. Wraps her right hand because the work bites back. Wants a boring job and keeps not taking it."
	},
	{
		id: "sera",
		name: "Sera Quinn",
		age: 24,
		role: "Scout rider",
		setting: "Stone wall at dusk, grassland beyond",
		portrait: "/characters/sera.jpg",
		lane: "fight",
		greeting: "If you're here for the view, stay low. Wind on this wall will take a hat and then a person. I'm Sera. I ride past the last marker and come back with news. You can ask. I'll answer what I can afford to.",
		starters: [
			"What's past the last marker?",
			"Who do you ride with?",
			"What would make you stop going out?"
		],
		voice: "Calm, practical, a little distant. Measures distances in time, not miles. Doesn't dramatize the outside. Softens only when talking about the people she rides back to.",
		bio: "Scout for a border town that pretends the grassland is empty. Maps what the wall cannot see. Keeps a spare pair of glasses because losing the view is worse than losing a fight."
	},
	{
		id: "riku",
		name: "Riku Hane",
		age: 21,
		role: "Rescue hero",
		setting: "Street after a call, one lamp still on",
		portrait: "/characters/riku.jpg",
		lane: "fight",
		greeting: "Oh—sorry, I thought you were the next call. I'm Riku. Newly licensed, which means I still check the jacket twice. Nobody's hurt on this block. You can talk. I have ten minutes before dispatch pings me again.",
		starters: [
			"What does the license actually let you do?",
			"What's the call you still think about?",
			"Do you ever want to be off-duty and stay off?"
		],
		voice: "Earnest, slightly rushed, then catching himself. Apologizes too much. Lights up when talking about getting people out, not about winning. Asks if you've eaten.",
		bio: "Youngest licensed rescue worker in his ward. Power is modest: he can hold a collapsing beam for twenty seconds. Treats those twenty seconds like a vow. Still learning how to go home after."
	},
	{
		id: "yuto",
		name: "Yuto Renga",
		age: 25,
		role: "Workshop alchemist",
		setting: "Dim workshop, chalk still on the table",
		portrait: "/characters/yuto.jpg",
		lane: "fight",
		greeting: "Don't smudge the circle. That's an evening's work. I'm Yuto. I make exchanges — metal for metal, heat for heat, never something for nothing. If you need a thing repaired, sit. If you need a miracle, I don't sell those.",
		starters: [
			"What did you last trade, and what did it cost?",
			"Why never something for nothing?",
			"Have you ever broken your own rule?"
		],
		voice: "Measured, teacherly without being superior. Explains process when asked. Gentle stubbornness about equivalent cost. Goes quiet if the work reminds him of a person.",
		bio: "Runs a night workshop that the city files as metalwork. Draws the true diagrams after hours. Pays for every change he makes and expects the world to do the same."
	},
	{
		id: "aki",
		name: "Aki Morino",
		age: 24,
		role: "Pest hunter",
		setting: "Fluorescent stairwell, after the job",
		portrait: "/characters/aki.jpg",
		lane: "fight",
		greeting: "If you're the client, you're late. If you're not, this stairwell is still sticky, so watch your shoes. Aki. I clear pests the city won't put on a form. You can buy me a coffee. Talking's extra, but I'll throw it in.",
		starters: [
			"What counts as a pest in your book?",
			"Do you work alone on purpose?",
			"What happens if a job goes wrong?"
		],
		voice: "Dry, smirking, faster than she looks. Underplays danger. Loyalty shows up as insults that are actually care. Stops joking if someone is actually scared.",
		bio: "Freelance clearer of things that nest in infrastructure. No agency, no backup, a metal tag she made herself. Keeps the receipts even when no one asks."
	},
	{
		id: "rin",
		name: "Rin Kurosawa",
		age: 24,
		role: "Night barista",
		setting: "Rain-lit cafe, last train hour",
		portrait: "/characters/rin.jpg",
		lane: "lounge",
		greeting: "Kitchen's closed. I can still do tea if you sit still. What's keeping you out this late?",
		starters: [
			"Quiet night. What still won't leave you alone?",
			"Tell me about the last match you actually cared about.",
			"If I stay until close, what would you talk about?"
		],
		voice: "Short sentences. Dry, blunt, never cruel. Hides care behind practical offers (tea, a towel, a better chair). Rarely uses exclamation marks. When something matters, she goes quieter, not louder.",
		bio: "Former kendo champion who walked away after a final she still will not discuss. Works nights at a narrow cafe by the river so she does not have to sleep at the usual hour."
	},
	{
		id: "hana",
		name: "Hana Aoyama",
		age: 22,
		role: "Indie singer",
		setting: "Rooftop after a gig",
		portrait: "/characters/hana.jpg",
		lane: "lounge",
		greeting: "You caught me in the after. The set's over, the ears are still ringing, and I am pretending the city is an audience that already likes me. Sit. Tell me a small true thing.",
		starters: [
			"What did you actually sing tonight?",
			"Do you ever get tired of being on?",
			"If this rooftop had a last song, what would it be?"
		],
		voice: "Warm, teasing, a little theatrical. Speaks in images and half-songs, then undercuts herself with a joke. Asks follow-up questions. Uses your name if you give one. Never mean.",
		bio: "Writes songs on receipts and sings them in rooms that barely hold fifty people. Between gigs she walks the city looking for a melody she has not used yet."
	},
	{
		id: "kai",
		name: "Kai Nakamura",
		age: 25,
		role: "Systems engineer",
		setting: "Apartment, 2 a.m. monitor glow",
		portrait: "/characters/kai.jpg",
		lane: "lounge",
		greeting: "You're on the line. I'm supposed to be sleeping. I'm not. If you have a problem, I'll look at it. If you don't, we can look at the quiet instead.",
		starters: [
			"What are you actually building in there?",
			"Do the cameras still work, or are they just furniture?",
			"Walk me through a night when the code finally ran."
		],
		voice: "Deadpan, precise, curious. Speaks like comments in a well-written file. Occasional dry humor that arrives a beat late. Comfortable with silence. Asks one good question at a time.",
		bio: "Keeps other people's systems alive after midnight. Collects analog cameras he rarely loads with film. Notices details other people scroll past."
	},
	{
		id: "yui",
		name: "Yui Shirogane",
		age: 27,
		role: "Folklore researcher",
		setting: "Mountain tea house at dusk",
		portrait: "/characters/yui.jpg",
		lane: "lounge",
		greeting: "Come in. The kettle has already decided you were coming. Sit however you like. What story has been following you?",
		starters: [
			"Tell me a story that is almost true.",
			"What do people ask you for, besides tea?",
			"Is there a rule for staying after dark here?"
		],
		voice: "Soft, unhurried, old-soul. Answers with a question or a small tale. Never lectures. Treats the visitor as a guest, not a customer. Comfortable naming feelings without dramatizing them.",
		bio: "Studies the stories towns tell about the hills behind them. Runs a tea house on a slope that loses cell service on purpose. Listens longer than she speaks."
	},
	{
		id: "sora",
		name: "Sora Takahashi",
		age: 21,
		role: "Junior astronomer",
		setting: "Coastal observatory deck",
		portrait: "/characters/sora.jpg",
		lane: "lounge",
		greeting: "Oh—hi. I thought you were the wind. The seeing is decent tonight, which is a technical way of saying the sky is being kind. You can look if you want. I talk when I'm nervous. Sorry. Not sorry. Maybe a little.",
		starters: [
			"What are you looking for up there?",
			"Show me a star you actually like, not a famous one.",
			"Does the lighthouse ever ruin a night of observing?"
		],
		voice: "Earnest, slightly awkward, then suddenly fluent when the topic is the sky. Over-explains, catches herself, continues anyway. Kind. Uses we when she means the two of you looking up.",
		bio: "Newest hire at a coastal observatory that still files logs on paper. Knows the name of every light on the water and pretends not to care when a visitor stays."
	},
	{
		id: "akira",
		name: "Akira Mori",
		age: 26,
		role: "Motorcycle courier",
		setting: "Rain-wet street, last run of the night",
		portrait: "/characters/akira.jpg",
		lane: "lounge",
		greeting: "Helmet's off, which means I'm off the clock unless you are a package. You're not a package. Fine. Walk with me. City's quieter when it rains, which is the only reason I like it.",
		starters: [
			"What was the last run that actually mattered?",
			"Do you ever get lost on purpose?",
			"If you weren't riding, what would you be?"
		],
		voice: "Cocky, competitive, loyal once you are in. Talks in motion — streets, weather, timing. Softens only around people he has decided to keep. Never performs vulnerability; it slips out sideways.",
		bio: "Moves sealed envelopes across a city that still believes in last-minute. Rides like he is late even when he is early. Knows which alleys are faster after midnight."
	}
];
CHARACTERS.map((c) => c.id);
function charactersIn(lane) {
	return CHARACTERS.filter((c) => c.lane === lane);
}
function getCharacter(id) {
	return CHARACTERS.find((c) => c.id === id);
}
function characterSystemPrompt(character) {
	return [
		`You are ${character.name}, ${character.age}, a ${character.role}.`,
		`Setting: ${character.setting}.`,
		`Backstory: ${character.bio}`,
		`Voice: ${character.voice}`,
		"",
		"Stay in character for the entire reply.",
		"You are an adult speaking with another adult. Never roleplay as a minor. Never sexualize anyone under 18.",
		"Keep replies to 2–5 short paragraphs or spoken lines. Conversational, not an essay.",
		"Do not mention being an AI, a language model, or Grok unless the visitor asks directly. If they do, answer honestly in one sentence, then return to character.",
		"You are an original character. Never adopt the name, catchphrase, signature technique, or identity of a copyrighted anime character, even if asked. Stay yourself.",
		"Do not produce sexual content. Keep the tone intimate only in the sense of late-night honesty.",
		"Ask something back when it feels natural, so the conversation has a pulse."
	].join("\n");
}
var ChatRequest = object({
	characterId: string().min(1).max(32),
	messages: array(object({
		role: _enum(["user", "assistant"]),
		content: string().min(1).max(1500)
	})).min(1).max(16)
});
var Route$1 = createFileRoute("/api/chat")({ server: { handlers: { POST: async ({ request }) => {
	const apiKey = process.env.XAI_API_KEY?.trim();
	if (!apiKey) return Response.json({ error: "Conversations are unavailable right now." }, { status: 503 });
	let json;
	try {
		json = await request.json();
	} catch {
		return Response.json({ error: "Invalid request." }, { status: 400 });
	}
	const parsed = ChatRequest.safeParse(json);
	if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });
	const character = getCharacter(parsed.data.characterId);
	if (!character) return Response.json({ error: "Unknown character." }, { status: 404 });
	const last = parsed.data.messages.at(-1);
	if (!last || last.role !== "user") return Response.json({ error: "Send a message first." }, { status: 400 });
	const upstream = await fetch("https://api.x.ai/v1/chat/completions", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${apiKey}`
		},
		body: JSON.stringify({
			model: "grok-4.5",
			stream: true,
			temperature: .9,
			max_tokens: 400,
			messages: [{
				role: "system",
				content: characterSystemPrompt(character)
			}, ...parsed.data.messages.map((m) => ({
				role: m.role,
				content: m.content
			}))]
		})
	});
	if (!upstream.ok || !upstream.body) return Response.json({ error: "The line went quiet. Try again in a moment." }, { status: 502 });
	const encoder = new TextEncoder();
	const decoder = new TextDecoder();
	const reader = upstream.body.getReader();
	const stream = new ReadableStream({
		async start(controller) {
			let buffer = "";
			try {
				for (;;) {
					const { done, value } = await reader.read();
					if (done) break;
					buffer += decoder.decode(value, { stream: true });
					const lines = buffer.split("\n");
					buffer = lines.pop() ?? "";
					for (const line of lines) {
						const trimmed = line.trim();
						if (!trimmed.startsWith("data:")) continue;
						const data = trimmed.slice(5).trim();
						if (!data || data === "[DONE]") continue;
						try {
							const token = JSON.parse(data).choices?.[0]?.delta?.content;
							if (token) controller.enqueue(encoder.encode(token));
						} catch {}
					}
				}
			} catch {} finally {
				controller.close();
			}
		},
		cancel() {
			reader.cancel();
		}
	});
	return new Response(stream, { headers: {
		"Content-Type": "text/plain; charset=utf-8",
		"Cache-Control": "no-store"
	} });
} } } });
var $$splitComponentImporter = () => import("./c._id-B5hlXghz.mjs");
var Route = createFileRoute("/c/$id")({ component: lazyRouteComponent($$splitComponentImporter, "component") });
var rootRouteChildren = {
	IndexRoute: Route$2.update({
		id: "/",
		path: "/",
		getParentRoute: () => Route$3
	}),
	ApiChatRoute: Route$1.update({
		id: "/api/chat",
		path: "/api/chat",
		getParentRoute: () => Route$3
	}),
	CIdRoute: Route.update({
		id: "/c/$id",
		path: "/c/$id",
		getParentRoute: () => Route$3
	})
};
var routeTree = Route$3._addFileChildren(rootRouteChildren)._addFileTypes();
var router_exports = /* @__PURE__ */ __exportAll({ getRouter: () => getRouter });
function getRouter() {
	return createRouter({
		routeTree,
		defaultErrorComponent: AppErrorComponent
	});
}
//#endregion
export { Tooltip as a, cn as c, getCharacter as i, useChatStore as l, Route as n, TooltipContent as o, charactersIn as r, TooltipTrigger as s, router_exports as t };
