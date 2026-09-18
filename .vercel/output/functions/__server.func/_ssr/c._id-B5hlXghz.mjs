import { i as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { _ as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { i as ArrowLeft, n as RotateCcw, r as ArrowUp } from "../_libs/lucide-react.mjs";
import { i as Slot } from "../_libs/@radix-ui/react-dismissable-layer+[...].mjs";
import { t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { a as Tooltip, c as cn, i as getCharacter, l as useChatStore, n as Route, o as TooltipContent, s as TooltipTrigger } from "./router-DBuesF5F.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/c._id-B5hlXghz.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var buttonVariants = cva("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[background-color,color,box-shadow,transform,opacity] duration-[var(--motion-quick)] ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 active:not-disabled:scale-[0.96]", {
	variants: {
		variant: {
			default: "bg-primary text-primary-foreground hover:bg-primary/90",
			secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
			ghost: "text-foreground hover:bg-secondary",
			outline: "bg-transparent text-foreground shadow-[var(--shadow-border)] hover:shadow-[var(--shadow-border-hover)]",
			destructive: "bg-destructive text-primary-foreground hover:bg-destructive/90"
		},
		size: {
			default: "h-11 px-4",
			sm: "h-9 px-3 text-xs",
			icon: "size-11",
			"icon-sm": "size-9"
		}
	},
	defaultVariants: {
		variant: "default",
		size: "default"
	}
});
var Button = import_react.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(asChild ? Slot : "button", {
		className: cn(buttonVariants({
			variant,
			size,
			className
		})),
		ref,
		...props
	});
});
Button.displayName = "Button";
var Textarea = import_react.forwardRef(({ className, ...props }, ref) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
		className: cn("flex min-h-11 w-full resize-none rounded-md bg-secondary px-3.5 py-2.5 text-base text-foreground shadow-[var(--shadow-border)] transition-[box-shadow] duration-[var(--motion-quick)] ease-[var(--ease-out)] placeholder:text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50", className),
		ref,
		...props
	});
});
Textarea.displayName = "Textarea";
var MAX_INPUT = 1200;
function newId() {
	return crypto.randomUUID();
}
function ChatThread({ character }) {
	const hydrated = useChatStore((s) => s.hydrated);
	const thread = useChatStore((s) => s.threads[character.id]);
	const ensureThread = useChatStore((s) => s.ensureThread);
	const append = useChatStore((s) => s.append);
	const setAssistantContent = useChatStore((s) => s.setAssistantContent);
	const clearThread = useChatStore((s) => s.clearThread);
	const [draft, setDraft] = (0, import_react.useState)("");
	const [pending, setPending] = (0, import_react.useState)(false);
	const bottomRef = (0, import_react.useRef)(null);
	const areaRef = (0, import_react.useRef)(null);
	const abortRef = (0, import_react.useRef)(null);
	const messages = thread ?? [];
	(0, import_react.useEffect)(() => {
		if (!hydrated) return;
		ensureThread(character.id, character.greeting);
	}, [
		hydrated,
		character.id,
		character.greeting,
		ensureThread
	]);
	(0, import_react.useEffect)(() => {
		bottomRef.current?.scrollIntoView({
			behavior: "smooth",
			block: "end"
		});
	}, [messages, pending]);
	(0, import_react.useEffect)(() => {
		return () => {
			abortRef.current?.abort();
		};
	}, [character.id]);
	async function send(text) {
		const content = text.trim();
		if (!content || pending) return;
		if (content.length > MAX_INPUT) {
			toast.error("That's a little long. Shorten it and try again.");
			return;
		}
		setDraft("");
		if (areaRef.current) areaRef.current.style.height = "auto";
		const userMsg = {
			id: newId(),
			role: "user",
			content
		};
		append(character.id, userMsg);
		const history = [...useChatStore.getState().threads[character.id] ?? []].filter((m) => m.content.trim().length > 0).slice(-16).map((m) => ({
			role: m.role,
			content: m.content
		}));
		const assistantId = newId();
		append(character.id, {
			id: assistantId,
			role: "assistant",
			content: ""
		});
		setPending(true);
		const controller = new AbortController();
		abortRef.current = controller;
		try {
			const res = await fetch("/api/chat", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				signal: controller.signal,
				body: JSON.stringify({
					characterId: character.id,
					messages: history
				})
			});
			if (!res.ok) {
				let message = "The line went quiet. Try again in a moment.";
				try {
					const body = await res.json();
					if (body.error) message = body.error;
				} catch {}
				throw new Error(message);
			}
			if (!res.body) throw new Error("The line went quiet. Try again in a moment.");
			const reader = res.body.getReader();
			const decoder = new TextDecoder();
			let acc = "";
			for (;;) {
				const { done, value } = await reader.read();
				if (done) break;
				acc += decoder.decode(value, { stream: true });
				setAssistantContent(character.id, assistantId, acc);
			}
			acc += decoder.decode();
			if (!acc.trim()) throw new Error("They didn't catch that. Try once more.");
			setAssistantContent(character.id, assistantId, acc.trim());
		} catch (err) {
			if (controller.signal.aborted) return;
			const message = err instanceof Error ? err.message : "The line went quiet. Try again in a moment.";
			toast.error(message);
			const current = useChatStore.getState().threads[character.id] ?? [];
			useChatStore.setState({ threads: {
				...useChatStore.getState().threads,
				[character.id]: current.filter((m) => m.id !== assistantId && m.id !== userMsg.id)
			} });
			setDraft(content);
		} finally {
			setPending(false);
			abortRef.current = null;
			areaRef.current?.focus();
		}
	}
	function onSubmit(e) {
		e.preventDefault();
		send(draft);
	}
	function onKeyDown(e) {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			send(draft);
		}
	}
	function resize(el) {
		el.style.height = "auto";
		el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
	}
	const showStarters = hydrated && messages.length <= 1 && !pending && messages.every((m) => m.role === "assistant");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative flex min-h-dvh flex-col bg-background text-foreground",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pointer-events-none absolute inset-x-0 top-0 h-64 overflow-hidden opacity-40",
				"aria-hidden": "true",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: character.portrait,
					alt: "",
					className: "size-full scale-110 object-cover object-top blur-2xl"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 bg-gradient-to-b from-background/40 via-background/80 to-background" })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-background/80 px-3 py-3 backdrop-blur-md sm:px-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						size: "icon",
						asChild: true,
						className: "shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/",
							"aria-label": "Back to roster",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {})
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: character.portrait,
						alt: "",
						className: "size-10 shrink-0 rounded-md object-cover object-top"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate font-medium leading-tight",
							children: character.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "truncate text-xs text-muted",
							children: [
								character.role,
								" · ",
								character.age
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
						asChild: true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "ghost",
							size: "icon",
							"aria-label": "Start over",
							disabled: pending,
							onClick: () => {
								abortRef.current?.abort();
								clearThread(character.id, character.greeting);
								setDraft("");
								setPending(false);
							},
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {})
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipContent, { children: "Start over" })] })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 sm:px-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-1 flex-col gap-5 py-6",
						children: [!hydrated ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4 pt-8",
							"aria-hidden": "true",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-16 w-4/5 rounded-lg bg-secondary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "ml-auto h-10 w-2/5 rounded-lg bg-secondary" })]
						}) : messages.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageBubble, {
							message: m,
							pending: pending && !m.content
						}, m.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: bottomRef })]
					}),
					showStarters ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-2 pb-3",
						children: character.starters.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => void send(s),
							className: "rounded-full bg-secondary px-3.5 py-2 text-left text-sm text-foreground shadow-[var(--shadow-border)] transition-[box-shadow,transform] duration-[var(--motion-quick)] ease-[var(--ease-out)] hover:shadow-[var(--shadow-border-hover)] active:scale-[0.96]",
							children: s
						}, s))
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("form", {
						onSubmit,
						className: "composer-pad sticky bottom-0 z-10 -mx-4 bg-background px-4 pt-2 sm:-mx-6 sm:px-6",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-end gap-2 rounded-xl bg-card p-2 shadow-[var(--shadow-border)]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								ref: areaRef,
								value: draft,
								maxLength: MAX_INPUT,
								rows: 1,
								placeholder: `Message ${character.name.split(" ")[0]}`,
								onChange: (e) => {
									setDraft(e.target.value);
									resize(e.currentTarget);
								},
								onKeyDown,
								disabled: pending,
								className: "max-h-40 min-h-11 rounded-lg border-0 bg-transparent px-3 py-2.5 shadow-none focus-visible:ring-0",
								"aria-label": "Message"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								size: "icon",
								className: "shrink-0 rounded-lg",
								disabled: pending || draft.trim().length === 0,
								"aria-label": "Send",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, {})
							})]
						})
					})
				]
			})
		]
	});
}
function MessageBubble({ message, pending }) {
	const isUser = message.role === "user";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("flex", isUser ? "justify-end" : "justify-start"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: cn("max-w-xl text-pretty text-base leading-relaxed", isUser ? "rounded-lg bg-secondary px-3.5 py-2.5 text-foreground" : "text-foreground"),
			children: pending && !message.content ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "typing-dots text-muted",
				"aria-label": "Writing",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "whitespace-pre-wrap",
				children: message.content
			})
		})
	});
}
function CharacterChat() {
	const { id } = Route.useParams();
	const character = getCharacter(id);
	if (!character) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-3xl",
				children: "They already left."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-sm text-muted text-pretty",
				children: "That seat is empty. Pick someone still at the table."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				asChild: true,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/",
					children: "Back to the roster"
				})
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChatThread, { character });
}
//#endregion
export { CharacterChat as component };
