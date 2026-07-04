import { createFileRoute, redirect } from "@tanstack/react-router";

import { db } from "@/lib/db";
import { createEntry } from "@/lib/entries";

export const Route = createFileRoute("/")({
	beforeLoad: async () => {
		const latest = await db.entries.orderBy("updatedAt").reverse().first();
		const entry = latest ?? (await createEntry());
		throw redirect({ to: "/e/$id", params: { id: entry.id } });
	},
});
