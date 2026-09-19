import { i as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { d as Mic, f as Image, i as Trash2, l as Phone, m as ArrowLeft, p as ArrowUp, s as RotateCcw, u as PhoneOff } from "../_libs/lucide-react.mjs";
import { _ as Link, v as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { C as startNightAudio, E as xpForMessage, T as useCustomStore, _ as bondProgress, b as getCharacter, c as Tooltip, d as useChatStore, f as useBondStore, g as MusicToggle, i as ttsVoiceFor, l as TooltipContent, n as Route, o as isCustomId, p as Button, r as speakable, s as personaOf, u as TooltipTrigger, w as stopNightAudio, x as isNightAudioWanted, y as cn } from "./router-Bds3rGX2.mjs";
import { t as Textarea } from "./textarea-B_zCn0tB.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/c._id-B3-SqStt.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function newId$1() {
	return crypto.randomUUID();
}
function pickMime() {
	return [
		"audio/webm;codecs=opus",
		"audio/webm",
		"audio/mp4"
	].find((type) => MediaRecorder.isTypeSupported(type));
}
async function playTts(text, voiceId, signal) {
	const spoken = speakable(text);
	if (!spoken) return;
	const res = await fetch("/api/tts", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		signal,
		body: JSON.stringify({
			text: spoken,
			voiceId
		})
	});
	if (!res.ok) throw new Error("Couldn't get a voice just then.");
	const blob = await res.blob();
	const url = URL.createObjectURL(blob);
	try {
		await new Promise((resolve, reject) => {
			const audio = new Audio(url);
			const finish = () => {
				audio.pause();
				audio.removeEventListener("ended", finish);
				audio.removeEventListener("error", fail);
				resolve();
			};
			const fail = () => {
				audio.removeEventListener("ended", finish);
				audio.removeEventListener("error", fail);
				reject(/* @__PURE__ */ new Error("Playback failed."));
			};
			audio.addEventListener("ended", finish);
			audio.addEventListener("error", fail);
			if (signal.aborted) {
				finish();
				return;
			}
			signal.addEventListener("abort", finish, { once: true });
			audio.play().catch(fail);
		});
	} finally {
		URL.revokeObjectURL(url);
	}
}
function VoiceCall({ character, bondLevel, onClose, onSpeaking }) {
	const append = useChatStore((s) => s.append);
	const addXp = useBondStore((s) => s.addXp);
	const [phase, setPhase] = (0, import_react.useState)("ringing");
	const [seconds, setSeconds] = (0, import_react.useState)(0);
	const [caption, setCaption] = (0, import_react.useState)("Connecting…");
	const recRef = (0, import_react.useRef)(null);
	const chunksRef = (0, import_react.useRef)([]);
	const streamRef = (0, import_react.useRef)(null);
	const abortRef = (0, import_react.useRef)(null);
	const holdingRef = (0, import_react.useRef)(false);
	const speakRef = (0, import_react.useRef)(onSpeaking);
	speakRef.current = onSpeaking;
	const voiceId = ttsVoiceFor(character);
	const extra = character.custom ? {
		persona: personaOf(character),
		portrait: character.portrait
	} : {};
	const firstName = character.name.split(" ")[0] ?? character.name;
	(0, import_react.useEffect)(() => {
		const resumeMix = isNightAudioWanted();
		stopNightAudio();
		const tick = window.setInterval(() => setSeconds((n) => n + 1), 1e3);
		const controller = new AbortController();
		abortRef.current = controller;
		(async () => {
			try {
				setPhase("speaking");
				speakRef.current(true);
				setCaption(character.greeting);
				await playTts(character.greeting, voiceId, controller.signal);
			} catch {
				if (!controller.signal.aborted) toast.error("Couldn't get a voice just then.");
			} finally {
				if (!controller.signal.aborted) {
					speakRef.current(false);
					setPhase("idle");
					setCaption("Hold to talk");
				}
			}
		})();
		return () => {
			window.clearInterval(tick);
			controller.abort();
			recRef.current?.stop();
			streamRef.current?.getTracks().forEach((t) => t.stop());
			speakRef.current(false);
			if (resumeMix) startNightAudio();
		};
	}, [
		character.greeting,
		character.id,
		voiceId
	]);
	async function transcribe(blob) {
		const data = new FormData();
		data.append("file", blob, "talk.webm");
		const res = await fetch("/api/stt", {
			method: "POST",
			body: data
		});
		const body = await res.json();
		if (!res.ok || !body.text) throw new Error(body.error ?? "I didn't catch that.");
		return body.text;
	}
	async function replyTo(text) {
		const userMsg = {
			id: newId$1(),
			role: "user",
			content: text
		};
		append(character.id, userMsg);
		addXp(character.id, xpForMessage(text, "voice"));
		const history = [...useChatStore.getState().threads[character.id] ?? []].filter((m) => m.content.trim().length > 0).slice(-12).map((m) => ({
			role: m.role,
			content: m.content
		}));
		const assistantId = newId$1();
		append(character.id, {
			id: assistantId,
			role: "assistant",
			content: ""
		});
		const controller = new AbortController();
		abortRef.current = controller;
		const res = await fetch("/api/chat", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			signal: controller.signal,
			body: JSON.stringify({
				characterId: character.id,
				messages: history,
				bondLevel,
				voice: true,
				...extra
			})
		});
		if (!res.ok || !res.body) throw new Error("The line went quiet.");
		const reader = res.body.getReader();
		const decoder = new TextDecoder();
		let acc = "";
		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			acc += decoder.decode(value, { stream: true });
			useChatStore.getState().setAssistantContent(character.id, assistantId, acc);
		}
		acc += decoder.decode();
		const spoken = acc.trim();
		if (!spoken) throw new Error("They didn't catch that.");
		useChatStore.getState().setAssistantContent(character.id, assistantId, spoken);
		setCaption(spoken);
		setPhase("speaking");
		speakRef.current(true);
		await playTts(spoken, voiceId, controller.signal);
	}
	async function finishRecording() {
		const rec = recRef.current;
		if (!rec) {
			setPhase("idle");
			setCaption("Hold to talk");
			return;
		}
		const blob = await new Promise((resolve) => {
			rec.addEventListener("stop", () => resolve(new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" })), { once: true });
			if (rec.state !== "inactive") rec.stop();
		});
		recRef.current = null;
		streamRef.current?.getTracks().forEach((t) => t.stop());
		streamRef.current = null;
		if (blob.size < 800) {
			setPhase("idle");
			setCaption("Hold to talk");
			return;
		}
		setPhase("thinking");
		setCaption("Listening…");
		try {
			const text = await transcribe(blob);
			setCaption(text);
			await replyTo(text);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Voice dropped.");
		} finally {
			speakRef.current(false);
			setPhase("idle");
			setCaption("Hold to talk");
		}
	}
	async function holdStart() {
		if (phase !== "idle" || holdingRef.current) return;
		holdingRef.current = true;
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
			if (!holdingRef.current) {
				stream.getTracks().forEach((t) => t.stop());
				return;
			}
			streamRef.current = stream;
			const mime = pickMime();
			const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : void 0);
			chunksRef.current = [];
			rec.ondataavailable = (e) => {
				if (e.data.size) chunksRef.current.push(e.data);
			};
			recRef.current = rec;
			rec.start();
			setPhase("recording");
			setCaption("Listening to you");
		} catch {
			holdingRef.current = false;
			toast.error("Mic is blocked. Allow it, or keep typing in chat.");
		}
	}
	function holdEnd() {
		if (!holdingRef.current) return;
		holdingRef.current = false;
		finishRecording();
	}
	const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
	const busy = phase === "thinking" || phase === "speaking" || phase === "ringing";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed inset-0 z-40 flex flex-col bg-background/80 text-foreground backdrop-blur-md",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: character.portrait,
				alt: "",
				className: cn("pointer-events-none absolute inset-0 size-full object-cover object-top opacity-50", phase === "speaking" && "mood-speak", phase === "recording" && "mood-listen")
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "chat-veil pointer-events-none absolute inset-0",
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative z-10 mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 py-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-center text-xs font-medium tracking-wide text-muted",
						children: clock
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-1 flex-col items-center justify-center gap-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "call-frame overflow-hidden rounded-xl",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: character.portrait,
									alt: "",
									className: "aspect-portrait w-48 object-cover object-top sm:w-56"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-center",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-3xl leading-none",
									children: firstName
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm text-muted",
									children: character.role
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "line-clamp-3 max-w-sm text-center text-sm text-pretty",
								children: caption
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "composer-pad flex items-center justify-center gap-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: busy,
							"aria-label": "Hold to talk",
							onPointerDown: (e) => {
								e.preventDefault();
								holdStart();
							},
							onPointerUp: holdEnd,
							onPointerCancel: holdEnd,
							className: cn("inline-flex size-20 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-[var(--motion-quick)] ease-[var(--ease-out)] touch-none select-none disabled:opacity-40", phase === "recording" && "scale-105"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "size-7" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "destructive",
							size: "icon",
							className: "size-14 rounded-full",
							"aria-label": "End call",
							onClick: onClose,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneOff, {})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-center text-xs text-subtle",
						children: "Hold the mic. Release to send."
					})
				]
			})
		]
	});
}
function moodFromText(text, opts = {}) {
	if (opts.speaking) return "sharp";
	const raw = text.trim();
	if (!raw) return opts.focused ? "listen" : "idle";
	if (/(sorry|lonely|tired|hurt|miss you|sad|empty)/i.test(raw)) return "down";
	if (/(hate|fight|angry|shut up|stupid|leave me)/i.test(raw)) return "tense";
	if (/(love|like you|beautiful|stay|proud|missed you|warm)/i.test(raw)) return "warm";
	if (/\?/.test(raw)) return "curious";
	if (/!{2,}/.test(raw) || /\b[A-Z]{4,}\b/.test(raw)) return "sharp";
	return "listen";
}
var MAX_INPUT = 1200;
var MAX_PICTURES = 3;
function newId() {
	return crypto.randomUUID();
}
function wantsPicture(text) {
	return /\b(pics?|pictures?|photos?|selfies?|images?)\b/i.test(text);
}
function ChatThread({ character }) {
	const navigate = useNavigate();
	const hydrated = useChatStore((s) => s.hydrated);
	const thread = useChatStore((s) => s.threads[character.id]);
	const ensureThread = useChatStore((s) => s.ensureThread);
	const append = useChatStore((s) => s.append);
	const setAssistantContent = useChatStore((s) => s.setAssistantContent);
	const setAssistantImage = useChatStore((s) => s.setAssistantImage);
	const clearThread = useChatStore((s) => s.clearThread);
	const removeCustom = useCustomStore((s) => s.remove);
	const xp = useBondStore((s) => s.xp[character.id] ?? 0);
	const addXp = useBondStore((s) => s.addXp);
	const bond = bondProgress(xp);
	const [draft, setDraft] = (0, import_react.useState)("");
	const [pending, setPending] = (0, import_react.useState)(false);
	const [focused, setFocused] = (0, import_react.useState)(false);
	const [calling, setCalling] = (0, import_react.useState)(false);
	const [speaking, setSpeaking] = (0, import_react.useState)(false);
	const bottomRef = (0, import_react.useRef)(null);
	const areaRef = (0, import_react.useRef)(null);
	const abortRef = (0, import_react.useRef)(null);
	const messages = thread ?? [];
	const pictureCount = messages.filter((m) => m.imageUrl).length;
	const firstName = character.name.split(" ")[0] ?? character.name;
	const extra = character.custom ? {
		persona: personaOf(character),
		portrait: character.portrait
	} : {};
	const mood = (0, import_react.useMemo)(() => moodFromText(draft, {
		focused,
		speaking
	}), [
		draft,
		focused,
		speaking
	]);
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
		if (wantsPicture(content)) {
			await requestPicture(content);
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
		addXp(character.id, xpForMessage(content, "chat"));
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
					messages: history,
					bondLevel: bond.level,
					...extra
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
	async function requestPicture(userText) {
		if (pending) return;
		if (pictureCount >= MAX_PICTURES) {
			toast.error("That's all the pictures for this thread.");
			return;
		}
		const content = userText?.trim() || "Send me a picture of where you are.";
		setDraft("");
		if (areaRef.current) areaRef.current.style.height = "auto";
		const userMsg = {
			id: newId(),
			role: "user",
			content
		};
		append(character.id, userMsg);
		addXp(character.id, xpForMessage(content, "picture"));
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
			const res = await fetch("/api/picture", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				signal: controller.signal,
				body: JSON.stringify({
					characterId: character.id,
					...extra
				})
			});
			if (!res.ok) {
				let message = "Couldn't take that picture. Try again in a moment.";
				try {
					const body = await res.json();
					if (body.error) message = body.error;
				} catch {}
				throw new Error(message);
			}
			const body = await res.json();
			if (!body.url) throw new Error("Couldn't take that picture. Try again in a moment.");
			setAssistantImage(character.id, assistantId, body.url, body.caption ?? "This is where I am tonight.");
		} catch (err) {
			if (controller.signal.aborted) return;
			const message = err instanceof Error ? err.message : "Couldn't take that picture. Try again in a moment.";
			toast.error(message);
			const current = useChatStore.getState().threads[character.id] ?? [];
			useChatStore.setState({ threads: {
				...useChatStore.getState().threads,
				[character.id]: current.filter((m) => m.id !== assistantId && m.id !== userMsg.id)
			} });
		} finally {
			setPending(false);
			abortRef.current = null;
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
		className: "relative flex min-h-dvh flex-col text-foreground",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: character.portrait,
				alt: "",
				className: cn("chat-portrait pointer-events-none fixed inset-0 size-full object-cover object-top", mood === "idle" ? "portrait-drift" : `mood-${mood}`)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: cn("chat-veil pointer-events-none fixed inset-0", `veil-${mood}`),
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "relative z-20 mx-3 mt-3 flex items-center gap-1 rounded-xl bg-background/55 px-1 py-1 shadow-[var(--shadow-border)] backdrop-blur-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						size: "icon",
						asChild: true,
						className: "shrink-0 rounded-full",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/",
							"aria-label": "Back to roster",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {})
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: character.portrait,
						alt: "",
						className: "size-9 shrink-0 rounded-full object-cover object-top"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1 py-1 pr-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-medium leading-tight",
								children: character.name
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "truncate text-xs text-muted",
								children: [
									"Lv. ",
									bond.level,
									" ",
									bond.title
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "bond-track mt-1",
								"aria-hidden": "true",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { width: `${Math.round(bond.ratio * 100)}%` } })
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MusicToggle, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
						asChild: true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "ghost",
							size: "icon",
							className: "shrink-0 rounded-full",
							"aria-label": "Voice call",
							disabled: pending,
							onClick: () => setCalling(true),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {})
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipContent, { children: "Call" })] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
						asChild: true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "ghost",
							size: "icon",
							className: "shrink-0 rounded-full",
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
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipContent, { children: "Start over" })] }),
					character.custom ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
						asChild: true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "ghost",
							size: "icon",
							className: "shrink-0 rounded-full",
							"aria-label": "Delete character",
							onClick: () => {
								abortRef.current?.abort();
								removeCustom(character.id);
								clearThread(character.id, character.greeting);
								navigate({ to: "/" });
							},
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {})
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipContent, { children: "Delete" })] }) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col px-3 pb-3 pt-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "chat-frame flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-1 flex-col justify-end overflow-y-auto px-3 pt-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col justify-end gap-3 pb-3",
								children: [!hydrated ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-3",
									"aria-hidden": "true",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-12 w-3/4 rounded-2xl bg-secondary/80" })
								}) : messages.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageBubble, {
									message: m,
									pending: pending && m.role === "assistant" && !m.content && !m.imageUrl
								}, m.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: bottomRef })]
							})
						}),
						showStarters ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "no-scrollbar flex gap-2 overflow-x-auto px-3 pb-3",
							children: character.starters.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => void send(s),
								className: "shrink-0 rounded-full bg-secondary/90 px-3 py-2 text-left text-sm text-foreground shadow-[var(--shadow-border)]",
								children: s
							}, s))
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("form", {
							onSubmit,
							className: "composer-pad px-2 pb-2 pt-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-end gap-1.5 rounded-full bg-card py-1 pr-1 pl-1 shadow-[var(--shadow-border)]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
										asChild: true,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											variant: "ghost",
											size: "icon",
											className: "shrink-0 rounded-full",
											disabled: pending || pictureCount >= MAX_PICTURES,
											onClick: () => void requestPicture(),
											"aria-label": "Ask for a picture",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, {})
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipContent, { children: "Ask for a picture" })] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
										ref: areaRef,
										value: draft,
										maxLength: MAX_INPUT,
										rows: 1,
										placeholder: `Message ${firstName}`,
										onChange: (e) => {
											setDraft(e.target.value);
											resize(e.currentTarget);
										},
										onFocus: () => setFocused(true),
										onBlur: () => setFocused(false),
										onKeyDown,
										disabled: pending,
										className: "max-h-40 min-h-11 rounded-none border-0 bg-transparent px-1 py-2.5 shadow-none focus-visible:ring-0",
										"aria-label": "Message"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "submit",
										size: "icon",
										className: "shrink-0 rounded-full",
										disabled: pending || draft.trim().length === 0,
										"aria-label": "Send",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, {})
									})
								]
							})
						})
					]
				})
			}),
			calling ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VoiceCall, {
				character,
				bondLevel: bond.level,
				onClose: () => {
					setCalling(false);
					setSpeaking(false);
				},
				onSpeaking: setSpeaking
			}) : null
		]
	});
}
function MessageBubble({ message, pending }) {
	const isUser = message.role === "user";
	const imageUrl = !pending ? message.imageUrl : void 0;
	if (imageUrl) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", {
		className: "w-52 overflow-hidden rounded-lg bg-card shadow-[var(--shadow-border)] sm:w-64",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src: imageUrl,
			alt: "",
			referrerPolicy: "no-referrer",
			className: "aspect-portrait w-full object-cover object-top"
		}), message.content ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("figcaption", {
			className: "px-3 py-2 text-sm leading-relaxed text-pretty",
			children: message.content
		}) : null]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("flex", isUser ? "justify-end" : "justify-start"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: cn("max-w-xs text-pretty text-sm leading-relaxed sm:max-w-sm sm:text-base", isUser ? "rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-primary-foreground" : "rounded-2xl rounded-bl-md bg-card/80 px-3.5 py-2 text-foreground shadow-[var(--shadow-border)] backdrop-blur-sm"),
			children: pending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "typing-dots text-muted",
				"aria-label": "Writing",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {})
				]
			}) : message.content ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "whitespace-pre-wrap",
				children: message.content
			}) : null
		})
	});
}
function CharacterChat() {
	const { id } = Route.useParams();
	const builtIn = getCharacter(id);
	const hydrated = useCustomStore((s) => s.hydrated);
	const custom = useCustomStore((s) => s.get(id));
	const character = builtIn ?? custom;
	if (isCustomId(id) && !hydrated) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "min-h-dvh bg-background" });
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
