import type { EngineEvents } from "./types";

/**
 * Plays audio blobs back-to-back as they arrive from a producer
 * (worker or API). Producer calls `enqueue` per chunk and `finish`
 * when no more chunks are coming.
 */
export class AudioQueuePlayer {
	private audio = new Audio();
	private queue: Blob[] = [];
	private url: string | null = null;
	private producerDone = false;
	private stopped = false;
	private idle = true;
	private started = false;

	constructor(
		private rate: number,
		private events: EngineEvents,
	) {
		this.audio.onended = () => this.playNext();
		this.audio.onerror = () => {
			if (!this.stopped) this.events.onError("Audio playback failed.");
		};
	}

	enqueue(blob: Blob): void {
		if (this.stopped) return;
		this.queue.push(blob);
		if (this.idle) this.playNext();
	}

	finish(): void {
		this.producerDone = true;
		if (this.idle && this.queue.length === 0 && !this.stopped) {
			this.events.onDone();
		}
	}

	pause(): void {
		this.audio.pause();
	}

	resume(): void {
		void this.audio.play().catch(() => {
			/* resume after stop is a no-op */
		});
	}

	stop(): void {
		this.stopped = true;
		this.audio.pause();
		this.audio.removeAttribute("src");
		this.releaseUrl();
		this.queue = [];
	}

	private playNext(): void {
		if (this.stopped) return;
		this.releaseUrl();
		const next = this.queue.shift();
		if (!next) {
			this.idle = true;
			if (this.producerDone) this.events.onDone();
			return;
		}
		this.idle = false;
		this.url = URL.createObjectURL(next);
		this.audio.src = this.url;
		this.audio.playbackRate = this.rate;
		void this.audio
			.play()
			.then(() => {
				if (!this.started) {
					this.started = true;
					this.events.onPlaying();
				}
			})
			.catch((err: unknown) => {
				if (!this.stopped) {
					this.events.onError(
						err instanceof Error ? err.message : "Playback was blocked.",
					);
				}
			});
	}

	private releaseUrl(): void {
		if (this.url) {
			URL.revokeObjectURL(this.url);
			this.url = null;
		}
	}
}
