import Dexie, { type EntityTable } from "dexie";

import type { AppSettings, JournalEntry } from "./types";

interface SettingsRow {
	id: string;
	value: AppSettings;
}

export const db = new Dexie("opentype") as Dexie & {
	entries: EntityTable<JournalEntry, "id">;
	settings: EntityTable<SettingsRow, "id">;
};

db.version(1).stores({
	entries: "id, updatedAt, createdAt",
	settings: "id",
});
