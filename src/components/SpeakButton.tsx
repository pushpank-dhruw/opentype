import { useStore } from "@tanstack/react-store";
import { useLiveQuery } from "dexie-react-hooks";
import { Loader2, Pause, Play, Square, Volume2 } from "lucide-react";
import { useEffect } from "react";

import { getEntry } from "@/lib/entries";
import { useSettings } from "@/lib/settings";
import {
	pauseReading,
	resumeReading,
	startReading,
	stopReading,
	ttsStore,
} from "@/lib/tts";

const BTN_CLASS =
	"grid size-9 place-items-center rounded-xl text-ink/60 transition-colors hover:bg-ink/8 hover:text-ink dark:text-ink-dark/60 dark:hover:bg-ink-dark/10 dark:hover:text-ink-dark";

/** Read-aloud control for an entry; lives in the top bar. */
export function SpeakButton({ entryId }: { entryId: string }) {
	const settings = useSettings();
	const state = useStore(ttsStore);
	// Live query so we always read the latest autosaved text.
	const entry = useLiveQuery(() => getEntry(entryId), [entryId]);

	// Don't leave orphaned audio running with no visible controls.
	useEffect(() => stopReading, []);

	const main = (() => {
		switch (state.status) {
			case "loading":
				return {
					label: `${state.note ?? "Preparing audio…"} — click to cancel`,
					icon: <Loader2 className="size-4.5 animate-spin" />,
					onClick: stopReading,
				};
			case "playing":
				return {
					label: "Pause reading",
					icon: <Pause className="size-4.5" />,
					onClick: pauseReading,
				};
			case "paused":
				return {
					label: "Resume reading",
					icon: <Play className="size-4.5" />,
					onClick: resumeReading,
				};
			default:
				return {
					label: state.error
						? `Read aloud — last attempt failed: ${state.error}`
						: "Read aloud",
					icon: <Volume2 className="size-4.5" />,
					onClick: () => startReading(entry?.contentText ?? "", settings.tts),
				};
		}
	})();

	return (
		<>
			<button
				type="button"
				aria-label={main.label}
				title={main.label}
				onClick={main.onClick}
				className={BTN_CLASS}
			>
				{main.icon}
			</button>
			{state.status !== "idle" && (
				<button
					type="button"
					aria-label="Stop reading"
					title="Stop reading"
					onClick={stopReading}
					className={BTN_CLASS}
				>
					<Square className="size-4" />
				</button>
			)}
		</>
	);
}
