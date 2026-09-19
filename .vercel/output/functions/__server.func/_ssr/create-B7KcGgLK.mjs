import { i as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { m as ArrowLeft } from "../_libs/lucide-react.mjs";
import { _ as Link, v as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { T as useCustomStore, a as characterFromPersona, g as MusicToggle, p as Button } from "./router-Bds3rGX2.mjs";
import { t as Textarea } from "./textarea-B_zCn0tB.mjs";
import { t as Input } from "./input-b0FXJQyX.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/create-B7KcGgLK.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function CreateCharacter() {
	const navigate = useNavigate();
	const add = useCustomStore((s) => s.add);
	const [pending, setPending] = (0, import_react.useState)(false);
	const [drawing, setDrawing] = (0, import_react.useState)(false);
	const [portrait, setPortrait] = (0, import_react.useState)("");
	const [name, setName] = (0, import_react.useState)("");
	const [age, setAge] = (0, import_react.useState)("24");
	const [role, setRole] = (0, import_react.useState)("");
	const [setting, setSetting] = (0, import_react.useState)("");
	const [look, setLook] = (0, import_react.useState)("");
	const [greeting, setGreeting] = (0, import_react.useState)("");
	const [voice, setVoice] = (0, import_react.useState)("");
	const [bio, setBio] = (0, import_react.useState)("");
	async function drawPortrait() {
		const ageNum = Number(age);
		if (!name.trim() || !role.trim() || look.trim().length < 4 || ageNum < 21) {
			toast.error("Name, age 21+, role, and a look first.");
			return;
		}
		setDrawing(true);
		try {
			const res = await fetch("/api/portrait", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					name: name.trim(),
					age: ageNum,
					role: role.trim(),
					look: look.trim(),
					setting: setting.trim() || void 0
				})
			});
			const body = await res.json();
			if (!res.ok || !body.url) throw new Error(body.error ?? "Couldn't draw that portrait.");
			setPortrait(body.url);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Couldn't draw that portrait.");
		} finally {
			setDrawing(false);
		}
	}
	function onSubmit(e) {
		e.preventDefault();
		if (pending) return;
		const ageNum = Number(age);
		if (ageNum < 21) {
			toast.error("Characters have to be 21 or older.");
			return;
		}
		if (!portrait) {
			toast.error("Draw a portrait first.");
			return;
		}
		setPending(true);
		const id = `u-${crypto.randomUUID().slice(0, 8)}`;
		const character = characterFromPersona(id, {
			name: name.trim(),
			age: ageNum,
			role: role.trim(),
			setting: setting.trim(),
			bio: bio.trim(),
			voice: voice.trim(),
			greeting: greeting.trim()
		}, portrait);
		const error = add(character);
		if (error) {
			toast.error(error);
			setPending(false);
			return;
		}
		navigate({
			to: "/c/$id",
			params: { id }
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "min-h-dvh bg-background text-foreground",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "sticky top-0 z-20 flex items-center gap-1 border-b border-border bg-background/90 px-2 py-2 backdrop-blur-md",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					size: "icon",
					asChild: true,
					className: "rounded-full",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						"aria-label": "Back to roster",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {})
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-xl",
					children: "New character"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "ml-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MusicToggle, {})
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit,
			className: "mx-auto flex w-full max-w-lg flex-col gap-5 px-4 py-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-end gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "aspect-portrait w-28 shrink-0 overflow-hidden rounded-lg bg-secondary",
						children: portrait ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: portrait,
							alt: "",
							className: "size-full object-cover object-top"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex size-full items-center justify-center text-sm text-subtle",
							children: "No face yet"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Look",
							htmlFor: "look",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								id: "look",
								value: look,
								onChange: (e) => setLook(e.target.value),
								maxLength: 220,
								rows: 3,
								placeholder: "Short dark hair, rust jacket, tired grin, rooftop at night",
								required: true
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "secondary",
							disabled: drawing,
							onClick: () => void drawPortrait(),
							children: drawing ? "Drawing…" : "Draw portrait"
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-3 gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Name",
						htmlFor: "name",
						className: "col-span-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							id: "name",
							value: name,
							onChange: (e) => setName(e.target.value),
							maxLength: 40,
							required: true
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Age",
						htmlFor: "age",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							id: "age",
							type: "number",
							min: 21,
							max: 80,
							value: age,
							onChange: (e) => setAge(e.target.value),
							required: true
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Role",
					htmlFor: "role",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						id: "role",
						value: role,
						onChange: (e) => setRole(e.target.value),
						maxLength: 40,
						placeholder: "Night baker",
						required: true
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Where are they",
					htmlFor: "setting",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						id: "setting",
						value: setting,
						onChange: (e) => setSetting(e.target.value),
						maxLength: 80,
						placeholder: "Kitchen, 2 a.m.",
						required: true
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Greeting",
					htmlFor: "greeting",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						id: "greeting",
						value: greeting,
						onChange: (e) => setGreeting(e.target.value),
						maxLength: 400,
						rows: 3,
						placeholder: "First thing they say when you sit down.",
						required: true
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "How they talk",
					htmlFor: "voice",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						id: "voice",
						value: voice,
						onChange: (e) => setVoice(e.target.value),
						maxLength: 400,
						rows: 3,
						placeholder: "Blunt, warm, swears, never explains a joke.",
						required: true
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Backstory",
					htmlFor: "bio",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						id: "bio",
						value: bio,
						onChange: (e) => setBio(e.target.value),
						maxLength: 500,
						rows: 4,
						placeholder: "Who they are when nobody's watching.",
						required: true
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "submit",
					disabled: pending || drawing,
					className: "h-12 rounded-lg",
					children: pending ? "Saving…" : "Open chat"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-subtle text-pretty",
					children: "Adults only. Stays on this device. No sexual content."
				})
			]
		})]
	});
}
function Field({ label, htmlFor, className, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: className ? `${className} block` : "block",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-1.5 block text-sm text-muted",
			children: label
		}), children]
	});
}
//#endregion
export { CreateCharacter as component };
