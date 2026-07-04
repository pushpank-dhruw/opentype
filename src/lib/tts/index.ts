import { Store } from "@tanstack/store";
import type { TTSSettings } from "../types";
import { startElevenLabs, startOpenAI } from "./api";
import { startBrowser } from "./browser";
import { startKokoro } from "./kokoro";
import type { TTSController } from "./types";

export { useBrowserVoices } from "./browser";
export { KOKORO_VOICES } from "./kokoro";

export type TTSStatus = "idle" | "loading" | "playing" | "paused";

export interface TTSState {
	status: TTSStatus;
	/** Loading detail, e.g. model download progress. */
	note: string | null;
	/** Last failure — shown until the next attempt starts. */
	error: string | null;
}

export const ttsStore = new Store<TTSState>({
	status: "idle",
	note: null,
	error: null,
});

let active: TTSController | null = null;

const events = {
	onStatus: (note: string) =>
		ttsStore.setState((s) => ({ ...s, status: "loading" as const, note })),
	onPlaying: () =>
		ttsStore.setState((s) => ({
			...s,
			status: "playing" as const,
			note: null,
		})),
	onDone: () => {
		active = null;
		ttsStore.setState(() => ({ status: "idle", note: null, error: null }));
	},
	onError: (message: string) => {
		active = null;
		ttsStore.setState(() => ({ status: "idle", note: null, error: message }));
	},
};

/** Start reading `text` aloud with the configured engine. */
export function startReading(text: string, tts: TTSSettings): void {
	stopReading();
	const trimmed = text.trim();
	if (!trimmed) return;

	ttsStore.setState(() => ({ status: "loading", note: null, error: null }));
	try {
		switch (tts.engine) {
			case "browser":
				active = startBrowser(trimmed, tts, events);
				break;
			case "kokoro":
				active = startKokoro(trimmed, tts, events);
				break;
			case "openai":
				active = startOpenAI(trimmed, tts, events);
				break;
			case "elevenlabs":
				active = startElevenLabs(trimmed, tts, events);
				break;
		}
	} catch (err) {
		events.onError(
			err instanceof Error ? err.message : "Could not start playback.",
		);
	}
}

export function pauseReading(): void {
	if (!active) return;
	active.pause();
	ttsStore.setState((s) => ({ ...s, status: "paused" }));
}

export function resumeReading(): void {
	if (!active) return;
	active.resume();
	ttsStore.setState((s) => ({ ...s, status: "playing" }));
}

export function stopReading(): void {
	if (active) {
		active.stop();
		active = null;
	}
	ttsStore.setState(() => ({ status: "idle", note: null, error: null }));
}
