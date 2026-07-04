export interface JournalEntry {
	/** crypto.randomUUID() */
	id: string;
	/** Derived from the first non-empty line of content */
	title: string;
	/** TipTap document as serialized JSON */
	contentJSON: string;
	/** Plain text mirror — used for TTS, search and word count */
	contentText: string;
	createdAt: number;
	updatedAt: number;
	wordCount: number;
}

export type TTSEngine = "browser" | "kokoro" | "openai" | "elevenlabs";

export interface TTSSettings {
	engine: TTSEngine;
	/** Voice id — engine-specific (browser voiceURI, kokoro voice, API voice name) */
	voice: string;
	/** Playback rate, 0.5 – 2 */
	rate: number;
	/** API key for openai/elevenlabs. Stored locally in IndexedDB only. */
	apiKey: string;
	/** Optional custom endpoint (OpenAI-compatible TTS server, e.g. local) */
	baseUrl: string;
	/** Model id for API engines */
	model: string;
}

export interface AppSettings {
	theme: "light" | "dark" | "system";
	font: "sans" | "serif" | "mono";
	/** Editor base font size in px */
	fontSize: number;
	tts: TTSSettings;
}

export interface BackupFile {
	app: "opentype";
	version: 1;
	exportedAt: number;
	entries: JournalEntry[];
	settings?: AppSettings;
}
