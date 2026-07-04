import { createFileRoute, Link } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { Trash2 } from "lucide-react";

import { TopBar } from "@/components/TopBar";
import { deleteEntry, listEntries } from "@/lib/entries";

export const Route = createFileRoute("/entries")({
	component: EntriesPage,
});

const dateFmt = new Intl.DateTimeFormat(undefined, {
	dateStyle: "medium",
	timeStyle: "short",
});

function EntriesPage() {
	const entries = useLiveQuery(listEntries, []);

	const onDelete = (id: string, title: string) => {
		if (window.confirm(`Move "${title}" to nowhere? This cannot be undone.`)) {
			void deleteEntry(id);
		}
	};

	return (
		<>
			<TopBar />
			<main className="mx-auto w-full max-w-2xl px-6 pt-28 pb-24">
				<h1 className="mb-6 font-semibold text-ink/80 text-xl tracking-tight dark:text-ink-dark/80">
					Entries
				</h1>
				{entries && entries.length === 0 && (
					<p className="text-ink/50 dark:text-ink-dark/50">
						Nothing here yet — start writing and your entries will appear.
					</p>
				)}
				<ul className="flex flex-col gap-1">
					{entries?.map((entry) => (
						<li key={entry.id} className="group relative">
							<Link
								to="/e/$id"
								params={{ id: entry.id }}
								className="block rounded-2xl px-4 py-3 transition-colors hover:bg-ink/4 dark:hover:bg-ink-dark/6"
							>
								<span className="block truncate font-medium text-ink/85 dark:text-ink-dark/85">
									{entry.title}
								</span>
								<span className="mt-0.5 block text-ink/40 text-xs tabular-nums dark:text-ink-dark/40">
									{dateFmt.format(entry.updatedAt)} · {entry.wordCount}{" "}
									{entry.wordCount === 1 ? "word" : "words"}
								</span>
							</Link>
							<button
								type="button"
								aria-label={`Delete ${entry.title}`}
								title="Delete entry"
								onClick={() => onDelete(entry.id, entry.title)}
								className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-ink/30 opacity-0 transition-all hover:bg-red-500/10 hover:text-red-500 focus-visible:opacity-100 group-hover:opacity-100 dark:text-ink-dark/30"
							>
								<Trash2 className="size-4" />
							</button>
						</li>
					))}
				</ul>
			</main>
		</>
	);
}
