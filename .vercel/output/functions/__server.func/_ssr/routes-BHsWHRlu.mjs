import { i as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { a as Shuffle, c as Plus, o as Search } from "../_libs/lucide-react.mjs";
import { _ as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { S as searchCharacters, T as useCustomStore, _ as bondProgress, d as useChatStore, f as useBondStore, g as MusicToggle, h as FILTERS, m as CHARACTERS, v as characterTags, y as cn } from "./router-Bds3rGX2.mjs";
import { t as Input } from "./input-b0FXJQyX.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BHsWHRlu.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function CharacterCard({ character, className }) {
	const xp = useBondStore((s) => s.xp[character.id] ?? 0);
	const bond = xp > 0 ? bondProgress(xp) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/c/$id",
		params: { id: character.id },
		className: cn("group relative block overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background", className),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
			className: "stagger-in relative aspect-portrait bg-card",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: character.portrait,
					alt: "",
					className: "absolute inset-0 size-full object-cover object-top transition-transform duration-[var(--motion-slow)] ease-[var(--ease-smooth-out)] group-hover:scale-105 group-focus-visible:scale-105"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "absolute inset-0 bg-linear-to-t from-background via-background/20 to-transparent",
					"aria-hidden": "true"
				}),
				bond ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "absolute top-2 left-2 rounded-full bg-background/70 px-2 py-0.5 text-xs font-medium text-foreground shadow-[var(--shadow-border)]",
					children: ["Lv. ", bond.level]
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "truncate text-xs font-medium tracking-wide text-muted",
						children: [character.custom ? "Yours · " : "", character.role]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "truncate font-display text-lg leading-tight text-foreground sm:text-xl",
						children: character.name.split(" ")[0]
					})]
				})
			]
		})
	});
}
function DustField() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "dust-field pointer-events-none",
		"aria-hidden": "true",
		children: Array.from({ length: 14 }, (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}, i))
	});
}
function DiscoverFeed({ feed }) {
	const custom = useCustomStore((s) => s.characters);
	const yours = custom.length > 0 ? {
		id: "yours",
		title: "Yours",
		characters: custom
	} : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PassingStrip, { characters: feed.passing }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeaturedRow, { characters: feed.featured }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ContinueStrip, {}),
			yours ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RailRow, { rail: yours }) : null,
			feed.rails.map((rail) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RailRow, { rail }, rail.id))
		]
	});
}
function PassingStrip({ characters }) {
	const loop = (0, import_react.useMemo)(() => [...characters, ...characters], [characters]);
	if (characters.length === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		"aria-label": "Passing through",
		className: "passing-wrap -mx-4 sm:-mx-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "passing-track",
			children: loop.map((character, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/c/$id",
				params: { id: character.id },
				className: "passing-item shrink-0",
				tabIndex: index >= characters.length ? -1 : 0,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: character.portrait,
					alt: "",
					className: "size-14 rounded-full object-cover object-top sm:size-16"
				})
			}, `${character.id}-${index}`))
		})
	});
}
function FeaturedRow({ characters }) {
	const scrollerRef = (0, import_react.useRef)(null);
	const hoverRef = (0, import_react.useRef)(false);
	(0, import_react.useEffect)(() => {
		const root = scrollerRef.current;
		if (!root || characters.length < 2) return;
		let index = 0;
		const id = window.setInterval(() => {
			if (hoverRef.current) return;
			index = (index + 1) % characters.length;
			const child = root.children[index];
			const first = root.children[0];
			if (!child || !first) return;
			root.scrollTo({
				left: child.offsetLeft - first.offsetLeft,
				behavior: "smooth"
			});
		}, 6500);
		return () => window.clearInterval(id);
	}, [characters]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Featured tonight",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted",
			children: "Tonight"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			ref: scrollerRef,
			onPointerEnter: () => {
				hoverRef.current = true;
			},
			onPointerLeave: () => {
				hoverRef.current = false;
			},
			className: "no-scrollbar relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6",
			children: characters.map((character) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/c/$id",
				params: { id: character.id },
				className: "featured-card group relative w-[78%] shrink-0 snap-start overflow-hidden rounded-xl sm:w-80",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "relative aspect-portrait bg-card",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: character.portrait,
							alt: "",
							className: "portrait-drift absolute inset-0 size-full object-cover object-top"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "absolute inset-0 bg-linear-to-t from-background via-background/25 to-transparent",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-medium tracking-wide text-muted",
									children: [character.custom ? "Yours · " : "", character.role]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-3xl leading-none",
									children: character.name.split(" ")[0]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 line-clamp-2 text-sm text-muted",
									children: character.setting
								})
							]
						})
					]
				})
			}, character.id))
		})]
	});
}
function RailRow({ rail }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": rail.title,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted",
			children: rail.title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 sm:-mx-6 sm:gap-3 sm:px-6",
			children: rail.characters.map((character) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CharacterCard, {
				character,
				className: "w-36 shrink-0 sm:w-40"
			}, character.id))
		})]
	});
}
function ContinueStrip() {
	const hydrated = useChatStore((s) => s.hydrated);
	const threads = useChatStore((s) => s.threads);
	const custom = useCustomStore((s) => s.characters);
	const recent = (0, import_react.useMemo)(() => {
		return [...custom, ...CHARACTERS].filter((c) => threads[c.id]?.some((m) => m.role === "user"));
	}, [threads, custom]);
	if (!hydrated || recent.length === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Continue chatting",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted",
			children: "Continue"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6",
			children: recent.map((character) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/c/$id",
				params: { id: character.id },
				className: "w-20 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-24",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: character.portrait,
					alt: "",
					className: "aspect-portrait w-full rounded-lg object-cover object-top"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1.5 truncate text-xs font-medium",
					children: character.name.split(" ")[0]
				})]
			}, character.id))
		})]
	});
}
var SEED_KEY = "yoru-shuffle-seed";
function mulberry32(seed) {
	let t = seed >>> 0;
	return () => {
		t += 1831565813;
		let r = Math.imul(t ^ t >>> 15, 1 | t);
		r ^= r + Math.imul(r ^ r >>> 7, 61 | r);
		return ((r ^ r >>> 14) >>> 0) / 4294967296;
	};
}
function shuffleList(list, seed) {
	const next = [...list];
	const rand = mulberry32(seed);
	for (let i = next.length - 1; i > 0; i -= 1) {
		const j = Math.floor(rand() * (i + 1));
		const a = next[i];
		const b = next[j];
		if (a === void 0 || b === void 0) continue;
		next[i] = b;
		next[j] = a;
	}
	return next;
}
function readShuffleSeed() {
	if (typeof sessionStorage === "undefined") return 1;
	const stored = sessionStorage.getItem(SEED_KEY);
	if (stored) {
		const n = Number(stored);
		if (Number.isFinite(n)) return n;
	}
	return writeShuffleSeed();
}
function writeShuffleSeed() {
	const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
	if (typeof sessionStorage !== "undefined") sessionStorage.setItem(SEED_KEY, String(seed));
	return seed;
}
var RAIL_SPECS = [
	{
		id: "for-you",
		title: "For you",
		take: 8
	},
	{
		id: "fight",
		title: "Sparring tonight",
		tag: "fight",
		take: 8
	},
	{
		id: "lounge",
		title: "After hours",
		tag: "lounge",
		take: 8
	},
	{
		id: "hunter",
		title: "On the hunt",
		tag: "hunter",
		take: 8
	},
	{
		id: "city",
		title: "City night",
		tag: "city",
		take: 8
	},
	{
		id: "magic",
		title: "Strange air",
		tag: "magic",
		take: 8
	},
	{
		id: "sea",
		title: "Out on the water",
		tag: "sea",
		take: 6
	}
];
function buildHomeFeed(pool = CHARACTERS, seed = 1) {
	const shuffled = shuffleList(pool, seed);
	const featured = shuffled.slice(0, 5);
	return {
		featured,
		passing: shuffled.slice(0, 14),
		rails: RAIL_SPECS.map((spec, index) => {
			const source = spec.tag ? shuffleList(pool.filter((c) => characterTags(c).includes(spec.tag)), seed + index + 11) : shuffled.filter((c) => !featured.some((f) => f.id === c.id));
			return {
				id: spec.id,
				title: spec.title,
				characters: source.slice(0, spec.take)
			};
		}).filter((rail) => rail.characters.length >= 3)
	};
}
function Home() {
	const [query, setQuery] = (0, import_react.useState)("");
	const [filter, setFilter] = (0, import_react.useState)("all");
	const [seed, setSeed] = (0, import_react.useState)(1);
	const [showAll, setShowAll] = (0, import_react.useState)(false);
	const custom = useCustomStore((s) => s.characters);
	const pool = filter === "mine" ? custom : [...custom, ...CHARACTERS];
	const results = (0, import_react.useMemo)(() => searchCharacters(query, filter, pool), [
		query,
		filter,
		pool
	]);
	const browsing = query.trim().length === 0 && filter === "all" && !showAll;
	const feed = (0, import_react.useMemo)(() => buildHomeFeed([...custom, ...CHARACTERS], seed), [custom, seed]);
	const shuffledResults = (0, import_react.useMemo)(() => shuffleList(results, seed + 99), [results, seed]);
	(0, import_react.useEffect)(() => {
		setSeed(readShuffleSeed());
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "relative min-h-dvh overflow-x-hidden bg-background text-foreground",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DustField, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-2xl leading-none tracking-tight",
								children: "Yoru"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "ml-auto flex items-center gap-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MusicToggle, {}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-label": "Shuffle the roster",
										onClick: () => {
											setShowAll(false);
											setSeed(writeShuffleSeed());
										},
										className: "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground transition-[transform,opacity] duration-[var(--motion-quick)] ease-[var(--ease-out)] hover:opacity-90 active:scale-95",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, { className: "size-4" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: "/create",
										"aria-label": "Create character",
										className: "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-[transform,opacity] duration-[var(--motion-quick)] ease-[var(--ease-out)] hover:opacity-90 active:scale-95",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-5" })
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
								className: "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: query,
								onChange: (e) => {
									setQuery(e.target.value);
									setShowAll(false);
								},
								placeholder: "Search characters",
								"aria-label": "Search characters",
								className: "h-11 rounded-lg bg-secondary pl-10 shadow-none",
								suppressHydrationWarning: true
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "no-scrollbar -mx-4 overflow-x-auto px-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex w-max gap-2 pb-1",
								children: FILTERS.map((chip) => {
									const active = filter === chip.id && !showAll;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-pressed": active,
										onClick: () => {
											setFilter(chip.id);
											setShowAll(false);
										},
										className: cn("h-10 rounded-full px-3.5 text-sm font-medium transition-[background-color,color] duration-[var(--motion-quick)] ease-[var(--ease-out)]", active ? "bg-primary text-primary-foreground" : "bg-secondary text-muted hover:text-foreground"),
										children: chip.label
									}, chip.id);
								})
							})
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative z-10 mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8",
				children: [browsing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DiscoverFeed, { feed }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-10 flex justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setShowAll(true),
						className: "h-11 rounded-full bg-secondary px-5 text-sm font-medium text-foreground",
						children: "Show everyone"
					})
				})] }) : shuffledResults.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-16 text-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-muted",
						children: filter === "mine" ? "No one of yours yet." : "No one by that name is awake."
					}), filter === "mine" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/create",
						className: "mt-4 inline-block text-sm text-foreground underline-offset-4 hover:underline",
						children: "Make one"
					}) : null]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"aria-label": "Characters",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mb-4 text-sm text-muted",
						children: `${shuffledResults.length} ${shuffledResults.length === 1 ? "character" : "characters"}`
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "character-grid grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4",
						children: shuffledResults.map((character) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CharacterCard, { character }, character.id))
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-10 max-w-md text-sm leading-relaxed text-subtle text-pretty",
					children: "Original adults. Make your own. Ask for a picture. Threads stay here."
				})]
			})
		]
	});
}
//#endregion
export { Home as component };
