import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
	Bold,
	Heading1,
	Heading2,
	Italic,
	List,
	ListOrdered,
	Quote,
	Strikethrough,
	Underline,
} from "lucide-react";
import type { ComponentType, ReactNode } from "react";

interface ToolButtonProps {
	label: string;
	active: boolean;
	onClick: () => void;
	children: ReactNode;
}

function ToolButton({ label, active, onClick, children }: ToolButtonProps) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			aria-pressed={active}
			onMouseDown={(e) => e.preventDefault()}
			onClick={onClick}
			className={`grid size-8 place-items-center rounded-lg transition-colors ${
				active
					? "bg-ink text-canvas dark:bg-ink-dark dark:text-canvas-dark"
					: "text-ink/70 hover:bg-ink/8 dark:text-ink-dark/70 dark:hover:bg-ink-dark/10"
			}`}
		>
			{children}
		</button>
	);
}

const marks: Array<{
	label: string;
	name: string;
	icon: ComponentType<{ className?: string }>;
	toggle: (editor: Editor) => void;
}> = [
	{
		label: "Bold",
		name: "bold",
		icon: Bold,
		toggle: (e) => e.chain().focus().toggleBold().run(),
	},
	{
		label: "Italic",
		name: "italic",
		icon: Italic,
		toggle: (e) => e.chain().focus().toggleItalic().run(),
	},
	{
		label: "Underline",
		name: "underline",
		icon: Underline,
		toggle: (e) => e.chain().focus().toggleUnderline().run(),
	},
	{
		label: "Strikethrough",
		name: "strike",
		icon: Strikethrough,
		toggle: (e) => e.chain().focus().toggleStrike().run(),
	},
];

export function BubbleToolbar({ editor }: { editor: Editor }) {
	const state = useEditorState({
		editor,
		selector: ({ editor: e }) => ({
			bold: e.isActive("bold"),
			italic: e.isActive("italic"),
			underline: e.isActive("underline"),
			strike: e.isActive("strike"),
			h1: e.isActive("heading", { level: 1 }),
			h2: e.isActive("heading", { level: 2 }),
			bulletList: e.isActive("bulletList"),
			orderedList: e.isActive("orderedList"),
			blockquote: e.isActive("blockquote"),
		}),
	});

	return (
		<BubbleMenu
			editor={editor}
			options={{ placement: "top", offset: 10 }}
			className="flex items-center gap-0.5 rounded-2xl border border-ink/8 bg-white/95 p-1 shadow-xl shadow-ink/10 backdrop-blur dark:border-ink-dark/10 dark:bg-canvas-dark/95 dark:shadow-black/40"
		>
			{marks.map(({ label, name, icon: Icon, toggle }) => (
				<ToolButton
					key={name}
					label={label}
					active={state[name as keyof typeof state]}
					onClick={() => toggle(editor)}
				>
					<Icon className="size-4" />
				</ToolButton>
			))}
			<span className="mx-1 h-5 w-px bg-ink/10 dark:bg-ink-dark/15" />
			<ToolButton
				label="Heading 1"
				active={state.h1}
				onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
			>
				<Heading1 className="size-4" />
			</ToolButton>
			<ToolButton
				label="Heading 2"
				active={state.h2}
				onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
			>
				<Heading2 className="size-4" />
			</ToolButton>
			<span className="mx-1 h-5 w-px bg-ink/10 dark:bg-ink-dark/15" />
			<ToolButton
				label="Bullet list"
				active={state.bulletList}
				onClick={() => editor.chain().focus().toggleBulletList().run()}
			>
				<List className="size-4" />
			</ToolButton>
			<ToolButton
				label="Numbered list"
				active={state.orderedList}
				onClick={() => editor.chain().focus().toggleOrderedList().run()}
			>
				<ListOrdered className="size-4" />
			</ToolButton>
			<ToolButton
				label="Quote"
				active={state.blockquote}
				onClick={() => editor.chain().focus().toggleBlockquote().run()}
			>
				<Quote className="size-4" />
			</ToolButton>
		</BubbleMenu>
	);
}
