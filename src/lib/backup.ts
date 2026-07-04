import { db } from "./db";
import { getSettings, saveSettings } from "./settings";
import type { BackupFile, JournalEntry } from "./types";

export async function exportBackup(): Promise<BackupFile> {
	const [entries, settings] = await Promise.all([
		db.entries.toArray(),
		getSettings(),
	]);
	// Never include the API key in exports — backups may be shared.
	const safeSettings = {
		...settings,
		tts: { ...settings.tts, apiKey: "" },
	};
	return {
		app: "opentype",
		version: 1,
		exportedAt: Date.now(),
		entries,
		settings: safeSettings,
	};
}

export function downloadBackup(backup: BackupFile): void {
	const blob = new Blob([JSON.stringify(backup, null, "\t")], {
		type: "application/json",
	});
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	const stamp = new Date(backup.exportedAt).toISOString().slice(0, 10);
	a.href = url;
	a.download = `opentype-backup-${stamp}.json`;
	a.click();
	URL.revokeObjectURL(url);
}

function isEntry(value: unknown): value is JournalEntry {
	if (typeof value !== "object" || value === null) return false;
	const v = value as Record<string, unknown>;
	return (
		typeof v.id === "string" &&
		typeof v.contentJSON === "string" &&
		typeof v.contentText === "string" &&
		typeof v.updatedAt === "number"
	);
}

export function parseBackup(json: string): BackupFile {
	const data = JSON.parse(json) as Partial<BackupFile>;
	if (data.app !== "opentype" || !Array.isArray(data.entries)) {
		throw new Error("Not a valid opentype backup file");
	}
	return {
		app: "opentype",
		version: 1,
		exportedAt: typeof data.exportedAt === "number" ? data.exportedAt : 0,
		entries: data.entries.filter(isEntry),
		settings: data.settings,
	};
}

/**
 * Merge a backup into the local database.
 * Existing entries win unless the imported copy is newer (updatedAt).
 * Returns the number of entries added or updated.
 */
export async function importBackup(backup: BackupFile): Promise<number> {
	let applied = 0;
	await db.transaction("rw", db.entries, async () => {
		for (const entry of backup.entries) {
			const existing = await db.entries.get(entry.id);
			if (!existing || entry.updatedAt > existing.updatedAt) {
				await db.entries.put(entry);
				applied++;
			}
		}
	});
	if (backup.settings) {
		// Never let an import overwrite a locally stored API key.
		const { tts, ...rest } = backup.settings;
		const current = await getSettings();
		await saveSettings({
			...rest,
			tts: { ...tts, apiKey: current.tts.apiKey },
		});
	}
	return applied;
}
