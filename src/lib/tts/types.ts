/** Callbacks every TTS engine reports through. */
export interface EngineEvents {
	/** Loading progress, e.g. model download percentage. */
	onStatus: (message: string) => void;
	/** Audio actually started playing. */
	onPlaying: () => void;
	/** Finished reading the full text. */
	onDone: () => void;
	onError: (message: string) => void;
}

/** Handle over an in-flight reading session. */
export interface TTSController {
	pause: () => void;
	resume: () => void;
	stop: () => void;
}
