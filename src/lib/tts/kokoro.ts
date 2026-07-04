import type { TTSSettings } from "../types";
import { AudioQueuePlayer } from "./audio-queue";
import type { KokoroRequest, KokoroResponse } from "./kokoro.worker";
import type { EngineEvents, TTSController } from "./types";

/** Curated Kokoro-82M voices (id → label shown in Settings). */
export const KOKORO_VOICES = [
	{ value: "af_heart", label: "Heart — US female" },
	{ value: "af_bella", label: "Bella — US female" },
	{ value: "af_nicole", label: "Nicole — US female, soft" },
	{ value: "am_michael", label: "Michael — US male" },
	{ value: "am_puck", label: "Puck — US male" },
	{ value: "bf_emma", label: "Emma — UK female" },
	{ value: "bm_george", label: "George — UK male" },
] as const;

let worker: Worker | null = null;
let requestId = 0;

function getWorker(): Worker {
	if (!worker) {
		worker = new Worker(new URL("./kokoro.worker.ts", import.meta.url), {
			type: "module",
		});
	}
	return worker;
}

/** Local AI voice — Kokoro-82M running entirely in a web worker. */
export function startKokoro(
	text: string,
	tts: TTSSettings,
	events: EngineEvents,
): TTSController {
	const id = ++requestId;
	const w = getWorker();
	const player = new AudioQueuePlayer(tts.rate, events);

	const onMessage = (event: MessageEvent<KokoroResponse>) => {
		const msg = event.data;
		if (msg.id !== id) return;
		switch (msg.type) {
			case "status":
				events.onStatus(msg.message);
				break;
			case "chunk":
				player.enqueue(new Blob([msg.buffer], { type: "audio/wav" }));
				break;
			case "done":
				player.finish();
				w.removeEventListener("message", onMessage);
				break;
			case "error":
				player.stop();
				events.onError(msg.message);
				w.removeEventListener("message", onMessage);
				break;
		}
	};

	w.addEventListener("message", onMessage);
	const request: KokoroRequest = {
		type: "generate",
		id,
		text,
		voice: tts.voice,
	};
	w.postMessage(request);

	return {
		pause: () => player.pause(),
		resume: () => player.resume(),
		stop: () => {
			const cancel: KokoroRequest = { type: "cancel" };
			w.postMessage(cancel);
			w.removeEventListener("message", onMessage);
			player.stop();
		},
	};
}
