import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useMemo } from "react";

import { BubbleToolbar } from "@/components/BubbleToolbar";
import { debounce } from "@/lib/debounce";
import { updateEntryContent } from "@/lib/entries";
import { useSettings } from "@/lib/settings";
import type { JournalEntry } from "@/lib/types";

const FONT_CLASS = {
	sans: "font-sans",
	serif: "font-serif",
	mono: "font-mono",
} as const;

export function Editor({ entry }: { entry: JournalEntry }) {
	const settings = useSettings();

	const save = useMemo(
		() =>
			debounce((json: string, text: string) => {
				void updateEntryContent(entry.id, json, text);
			}, 500),
		[entry.id],
	);

	const editor = useEditor(
		{
			extensions: [
				StarterKit,
				Placeholder.configure({ placeholder: "Start writing…" }),
				CharacterCount,
			],
			content: entry.contentJSON ? JSON.parse(entry.contentJSON) : "",
			autofocus: "end",
			editorProps: {
				attributes: {
					class: "tiptap-canvas focus:outline-none",
					"aria-label": "Journal entry",
				},
			},
			onUpdate: ({ editor: e }) => {
				save(JSON.stringify(e.getJSON()), e.getText());
			},
		},
		[entry.id],
	);

	// Persist any pending edits when leaving the page / unmounting.
	useEffect(() => {
		const flush = () => save.flush();
		window.addEventListener("beforeunload", flush);
		return () => {
			window.removeEventListener("beforeunload", flush);
			save.flush();
		};
	}, [save]);

	const words = useEditorState({
		editor,
		selector: ({ editor: e }) =>
			(e?.storage.characterCount.words() as number) ?? 0,
	});

	if (!editor) return null;

	return (
		<div
			className={`mx-auto w-full max-w-2xl px-6 pt-28 pb-40 ${FONT_CLASS[settings.font]}`}
			style={{ fontSize: `${settings.fontSize}px` }}
		>
			<BubbleToolbar editor={editor} />
			<EditorContent editor={editor} />
			<output
				aria-label="Word count"
				className="fixed right-5 bottom-4 text-xs tabular-nums text-ink/35 select-none dark:text-ink-dark/35"
			>
				{words} {words === 1 ? "word" : "words"}
			</output>
		</div>
	);
}
