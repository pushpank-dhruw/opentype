import { createFileRoute, redirect } from "@tanstack/react-router";

import { Editor } from "@/components/Editor";
import { SpeakButton } from "@/components/SpeakButton";
import { TopBar } from "@/components/TopBar";
import { getEntry } from "@/lib/entries";

export const Route = createFileRoute("/e/$id")({
	loader: async ({ params }) => {
		const entry = await getEntry(params.id);
		if (!entry) throw redirect({ to: "/" });
		return entry;
	},
	gcTime: 0,
	component: EntryPage,
});

function EntryPage() {
	const entry = Route.useLoaderData();
	return (
		<>
			<TopBar actions={<SpeakButton entryId={entry.id} />} />
			<Editor key={entry.id} entry={entry} />
		</>
	);
}
