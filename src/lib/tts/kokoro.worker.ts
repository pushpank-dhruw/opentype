import { chunkText } from "./chunk";

/**
 * Web worker that runs Kokoro-82M fully in the browser via kokoro-js
 * (onnxruntime WebGPU when available, WASM otherwise). The model is
 * downloaded once on first use and cached by the browser afterwards.
 */

export type KokoroRequest =
	| { type: "generate"; id: number; text: string; voice: string }
	| { type: "cancel" };

export type KokoroResponse =
	| { type: "status"; id: number; message: string }
	| { type: "chunk"; id: number; buffer: ArrayBuffer }
	| { type: "done"; id: number }
	| { type: "error"; id: number; message: string };

interface RawAudioLike {
	toWav: () => ArrayBuffer;
}

interface KokoroModelLike {
	generate: (
		text: string,
		options: { voice?: string },
	) => Promise<RawAudioLike>;
}

interface KokoroModuleLike {
	KokoroTTS: {
		from_pretrained: (
			modelId: string,
			options: Record<string, unknown>,
		) => Promise<KokoroModelLike>;
	};
}

const scope = self as unknown as Worker;

let modelPromise: Promise<KokoroModelLike> | null = null;
let activeId = 0;

function post(message: KokoroResponse, transfer?: Transferable[]): void {
	scope.postMessage(message, transfer ?? []);
}

function loadModel(id: number): Promise<KokoroModelLike> {
	if (!modelPromise) {
		modelPromise = (async () => {
			const mod = (await import("kokoro-js")) as unknown as KokoroModuleLike;
			const device = "gpu" in navigator ? "webgpu" : "wasm";
			return mod.KokoroTTS.from_pretrained(
				"onnx-community/Kokoro-82M-v1.0-ONNX",
				{
					device,
					dtype: device === "webgpu" ? "fp32" : "q8",
					progress_callback: (p: { status?: string; progress?: number }) => {
						if (p.status === "progress" && typeof p.progress === "number") {
							post({
								type: "status",
								id,
								message: `Downloading voice model… ${Math.round(p.progress)}%`,
							});
						}
					},
				},
			);
		})().catch((err: unknown) => {
			// Allow retrying after a failed download.
			modelPromise = null;
			throw err;
		});
	}
	return modelPromise;
}

scope.onmessage = async (event: MessageEvent<KokoroRequest>) => {
	const msg = event.data;

	if (msg.type === "cancel") {
		activeId = 0;
		return;
	}

	activeId = msg.id;
	try {
		post({ type: "status", id: msg.id, message: "Loading voice model…" });
		const model = await loadModel(msg.id);
		for (const chunk of chunkText(msg.text)) {
			if (activeId !== msg.id) return;
			const audio = await model.generate(chunk, {
				voice: msg.voice || "af_heart",
			});
			if (activeId !== msg.id) return;
			const wav = audio.toWav();
			post({ type: "chunk", id: msg.id, buffer: wav }, [wav]);
		}
		if (activeId === msg.id) post({ type: "done", id: msg.id });
	} catch (err) {
		if (activeId === msg.id) {
			post({
				type: "error",
				id: msg.id,
				message:
					err instanceof Error ? err.message : "Speech generation failed.",
			});
		}
	}
};
