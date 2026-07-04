import { useEffect, useState } from "react";
import type { TTSSettings } from "../types";
import { chunkText } from "./chunk";
import type { EngineEvents, TTSController } from "./types";

/** Web Speech API — free, offline, uses the device's built-in voices. */
export function startBrowser(
	text: string,
	tts: TTSSettings,
	events: EngineEvents,
): TTSController {
	if (!("speechSynthesis" in window)) {
		throw new Error("This browser does not support speech synthesis.");
	}
	const synth = window.speechSynthesis;
	synth.cancel();

	const chunks = chunkText(text);
	const voice = synth.getVoices().find((v) => v.voiceURI === tts.voice) ?? null;
	let index = 0;
	let stopped = false;

	const speakNext = () => {
		if (stopped) return;
		const chunk = chunks[index];
		if (!chunk) {
			events.onDone();
			return;
		}
		index += 1;
		const utterance = new SpeechSynthesisUtterance(chunk);
		if (voice) utterance.voice = voice;
		utterance.rate = tts.rate;
		utterance.onstart = () => {
			if (index === 1) events.onPlaying();
		};
		utterance.onend = () => speakNext();
		utterance.onerror = (e) => {
			// Cancellation surfaces as an "error" — not a real failure.
			if (e.error === "canceled" || e.error === "interrupted") return;
			stopped = true;
			events.onError(`Speech failed (${e.error}).`);
		};
		synth.speak(utterance);
	};

	speakNext();

	return {
		pause: () => synth.pause(),
		resume: () => synth.resume(),
		stop: () => {
			stopped = true;
			synth.cancel();
		},
	};
}

/** Live list of device voices (they load asynchronously in Chromium). */
export function useBrowserVoices(): SpeechSynthesisVoice[] {
	const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

	useEffect(() => {
		if (!("speechSynthesis" in window)) return;
		const update = () => setVoices(window.speechSynthesis.getVoices());
		update();
		window.speechSynthesis.addEventListener("voiceschanged", update);
		return () =>
			window.speechSynthesis.removeEventListener("voiceschanged", update);
	}, []);

	return voices;
}
