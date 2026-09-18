import { _ as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { r as charactersIn } from "./router-DBuesF5F.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-ynCLo0-P.js
var import_jsx_runtime = require_jsx_runtime();
function CharacterCard({ character }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/c/$id",
		params: { id: character.id },
		className: "group relative block overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
			className: "stagger-in relative aspect-portrait bg-card",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: character.portrait,
					alt: "",
					className: "absolute inset-0 size-full object-cover object-top transition-transform duration-[var(--motion-slow)] ease-[var(--ease-smooth-out)] group-hover:scale-105 group-focus-visible:scale-105"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "absolute inset-0 bg-linear-to-t from-background via-background/30 to-transparent",
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4 sm:p-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium tracking-widest text-muted uppercase",
							children: character.role
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-2xl leading-tight text-foreground text-balance sm:text-3xl",
							children: character.name
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "max-w-xs text-sm leading-snug text-muted text-pretty",
							children: character.setting
						})
					]
				})
			]
		})
	});
}
function Home() {
	const fight = charactersIn("fight");
	const lounge = charactersIn("lounge");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "min-h-dvh bg-background text-foreground",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto w-full max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pt-16",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "mb-12 max-w-xl sm:mb-16",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-4 text-xs font-medium tracking-widest text-muted uppercase",
							children: "Open until last light"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-display text-5xl leading-tight tracking-tight text-balance sm:text-6xl",
							children: "Yoru"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-4 max-w-md text-lg leading-relaxed text-muted text-pretty",
							children: "Late conversations with original characters. The loud ones first. The quiet ones still awake downstairs."
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Roster, {
					label: "Still in the fight",
					hint: "Twelve seats from the big tropes. Original names, original worlds.",
					characters: fight
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Roster, {
					label: "After hours",
					hint: "If you'd rather sit than spar.",
					characters: lounge
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-12 max-w-md text-sm leading-relaxed text-subtle text-pretty",
					children: "Original adults. Threads stay on this device."
				})
			]
		})
	});
}
function Roster({ label, hint, characters }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": label,
		className: "mb-14 sm:mb-16",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-5 max-w-lg",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-display text-3xl leading-tight tracking-tight text-balance",
				children: label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm leading-relaxed text-muted text-pretty",
				children: hint
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "character-grid grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:gap-5",
			children: characters.map((character) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CharacterCard, { character }, character.id))
		})]
	});
}
//#endregion
export { Home as component };
