import type { TTSSettings } from "../types";
import { AudioQueuePlayer } from "./audio-queue";
import { chunkText } from "./chunk";
import type { EngineEvents, TTSController } from "./types";

/** Long texts are sent as sequential requests of roughly this size. */
const API_CHUNK_LENGTH = 3000;

type Synthesize = (chunk: string, signal: AbortSignal) => Promise<Blob>;

/**
 * Shared driver for HTTP-based engines: fetch audio chunk by chunk,
 * feeding the playback queue so reading starts before the full text
 * has been synthesized.
 */
function startHttpEngine(
	text: string,
	rate: number,
	events: EngineEvents,
	synthesize: Synthesize,
): TTSController {
	const player = new AudioQueuePlayer(rate, events);
	const aborter = new AbortController();

	void (async () => {
		for (const chunk of chunkText(text, API_CHUNK_LENGTH)) {
			if (aborter.signal.aborted) return;
			const blob = await synthesize(chunk, aborter.signal);
			if (aborter.signal.aborted) return;
			player.enqueue(blob);
		}
		player.finish();
	})().catch((err: unknown) => {
		if (aborter.signal.aborted) return;
		player.stop();
		events.onError(
			err instanceof Error ? err.message : "Speech synthesis failed.",
		);
	});

	return {
		pause: () => player.pause(),
		resume: () => player.resume(),
		stop: () => {
			aborter.abort();
			player.stop();
		},
	};
}

async function requireOk(res: Response): Promise<Response> {
	if (res.ok) return res;
	let detail = "";
	try {
		detail = (await res.text()).slice(0, 200);
	} catch {
		/* body unavailable */
	}
	throw new Error(`Speech request failed (${res.status}). ${detail}`.trim());
}

/**
 * OpenAI `/v1/audio/speech` — also covers any OpenAI-compatible local
 * server (Kokoro-FastAPI, LM Studio, OpenedAI-Speech, …) via `baseUrl`.
 */
export function startOpenAI(
	text: string,
	tts: TTSSettings,
	events: EngineEvents,
): TTSController {
	const base = (tts.baseUrl.trim() || "https://api.openai.com/v1").replace(
		/\/+$/,
		"",
	);
	return startHttpEngine(text, tts.rate, events, async (chunk, signal) => {
		const res = await requireOk(
			await fetch(`${base}/audio/speech`, {
				method: "POST",
				signal,
				headers: {
					"Content-Type": "application/json",
					...(tts.apiKey ? { Authorization: `Bearer ${tts.apiKey}` } : {}),
				},
				body: JSON.stringify({
					model: tts.model.trim() || "gpt-4o-mini-tts",
					voice: tts.voice.trim() || "alloy",
					input: chunk,
					response_format: "mp3",
				}),
			}),
		);
		return res.blob();
	});
}

/** ElevenLabs text-to-speech API. */
export function startElevenLabs(
	text: string,
	tts: TTSSettings,
	events: EngineEvents,
): TTSController {
	if (!tts.apiKey) {
		throw new Error("Add your ElevenLabs API key in Settings first.");
	}
	// Default voice: "Rachel", ElevenLabs' standard demo voice.
	const voice = tts.voice.trim() || "21m00Tcm4TlvDq8ikWAM";
	return startHttpEngine(text, tts.rate, events, async (chunk, signal) => {
		const res = await requireOk(
			await fetch(
				`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`,
				{
					method: "POST",
					signal,
					headers: {
						"Content-Type": "application/json",
						"xi-api-key": tts.apiKey,
					},
					body: JSON.stringify({
						text: chunk,
						model_id: tts.model.trim() || "eleven_multilingual_v2",
					}),
				},
			),
		);
		return res.blob();
	});
}
