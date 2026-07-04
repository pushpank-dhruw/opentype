import { db } from "./db";
import type { JournalEntry } from "./types";

const UNTITLED = "Untitled entry";

/** First non-empty line of the plain text, trimmed to 80 chars. */
export function deriveTitle(text: string): string {
	const line = text
		.split("\n")
		.map((l) => l.trim())
		.find((l) => l.length > 0);
	if (!line) return UNTITLED;
	return line.length > 80 ? `${line.slice(0, 79)}…` : line;
}

export function countWords(text: string): number {
	const words = text.trim().split(/\s+/).filter(Boolean);
	return words.length;
}

export async function createEntry(): Promise<JournalEntry> {
	const now = Date.now();
	const entry: JournalEntry = {
		id: crypto.randomUUID(),
		title: UNTITLED,
		contentJSON: "",
		contentText: "",
		createdAt: now,
		updatedAt: now,
		wordCount: 0,
	};
	await db.entries.add(entry);
	return entry;
}

export async function updateEntryContent(
	id: string,
	contentJSON: string,
	contentText: string,
): Promise<void> {
	await db.entries.update(id, {
		contentJSON,
		contentText,
		title: deriveTitle(contentText),
		wordCount: countWords(contentText),
		updatedAt: Date.now(),
	});
}

export async function deleteEntry(id: string): Promise<void> {
	await db.entries.delete(id);
}

export function listEntries(): Promise<JournalEntry[]> {
	return db.entries.orderBy("updatedAt").reverse().toArray();
}

export function getEntry(id: string): Promise<JournalEntry | undefined> {
	return db.entries.get(id);
}
