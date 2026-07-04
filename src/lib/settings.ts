import { useLiveQuery } from "dexie-react-hooks";

import { db } from "./db";
import type { AppSettings, TTSSettings } from "./types";

export const DEFAULT_SETTINGS: AppSettings = {
	theme: "system",
	font: "sans",
	fontSize: 17,
	tts: {
		engine: "browser",
		voice: "",
		rate: 1,
		apiKey: "",
		baseUrl: "",
		model: "",
	},
};

const SETTINGS_ID = "app";

export async function getSettings(): Promise<AppSettings> {
	const row = await db.settings.get(SETTINGS_ID);
	return row ? { ...DEFAULT_SETTINGS, ...row.value } : DEFAULT_SETTINGS;
}

/** Shallow patch, except `tts` which merges field-by-field. */
export type SettingsPatch = Partial<Omit<AppSettings, "tts">> & {
	tts?: Partial<TTSSettings>;
};

export async function saveSettings(patch: SettingsPatch): Promise<void> {
	const current = await getSettings();
	const next: AppSettings = {
		...current,
		...patch,
		tts: { ...current.tts, ...patch.tts },
	};
	await db.settings.put({ id: SETTINGS_ID, value: next });
}

/** Live-updating settings, falls back to defaults while loading. */
export function useSettings(): AppSettings {
	const row = useLiveQuery(() => db.settings.get(SETTINGS_ID), []);
	if (!row) return DEFAULT_SETTINGS;
	return {
		...DEFAULT_SETTINGS,
		...row.value,
		tts: { ...DEFAULT_SETTINGS.tts, ...row.value.tts },
	};
}
