import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";

import { TopBar } from "@/components/TopBar";
import {
	downloadBackup,
	exportBackup,
	importBackup,
	parseBackup,
} from "@/lib/backup";
import { type SettingsPatch, saveSettings, useSettings } from "@/lib/settings";
import { KOKORO_VOICES, useBrowserVoices } from "@/lib/tts";
import type { TTSEngine, TTSSettings } from "@/lib/types";

export const Route = createFileRoute("/settings")({
	component: SettingsPage,
});

function Section({
	title,
	children,
}: {
	title: string;
	children: React.ReactNode;
}) {
	return (
		<section className="mb-8">
			<h2 className="mb-3 font-medium text-ink/50 text-xs uppercase tracking-widest dark:text-ink-dark/50">
				{title}
			</h2>
			<div className="flex flex-col gap-3">{children}</div>
		</section>
	);
}

function Segmented<T extends string>({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: T;
	options: Array<{ value: T; label: string }>;
	onChange: (value: T) => void;
}) {
	return (
		<div className="flex items-center justify-between gap-4">
			<span className="text-ink/75 text-sm dark:text-ink-dark/75">{label}</span>
			<div className="flex rounded-xl bg-ink/5 p-0.5 dark:bg-ink-dark/8">
				{options.map((opt) => (
					<button
						key={opt.value}
						type="button"
						aria-pressed={value === opt.value}
						onClick={() => onChange(opt.value)}
						className={`rounded-[10px] px-3 py-1.5 text-sm transition-colors ${
							value === opt.value
								? "bg-white text-ink shadow-sm dark:bg-canvas-dark dark:text-ink-dark"
								: "text-ink/55 hover:text-ink dark:text-ink-dark/55 dark:hover:text-ink-dark"
						}`}
					>
						{opt.label}
					</button>
				))}
			</div>
		</div>
	);
}

const INPUT_CLASS =
	"w-48 rounded-xl border border-ink/10 bg-transparent px-3 py-1.5 text-ink text-sm outline-none transition-colors focus:border-ink/30 dark:border-ink-dark/15 dark:text-ink-dark dark:focus:border-ink-dark/40";

function InputRow({
	label,
	type = "text",
	value,
	placeholder,
	onChange,
}: {
	label: string;
	type?: "text" | "password";
	value: string;
	placeholder?: string;
	onChange: (value: string) => void;
}) {
	const id = `tts-${label.toLowerCase().replace(/\s+/g, "-")}`;
	return (
		<div className="flex items-center justify-between gap-4">
			<label htmlFor={id} className="text-ink/75 text-sm dark:text-ink-dark/75">
				{label}
			</label>
			<input
				id={id}
				type={type}
				value={value}
				placeholder={placeholder}
				autoComplete="off"
				spellCheck={false}
				onChange={(e) => onChange(e.target.value)}
				className={INPUT_CLASS}
			/>
		</div>
	);
}

function VoiceSelect({
	value,
	options,
	onChange,
}: {
	value: string;
	options: Array<{ value: string; label: string }>;
	onChange: (value: string) => void;
}) {
	return (
		<div className="flex items-center justify-between gap-4">
			<label
				htmlFor="tts-voice"
				className="text-ink/75 text-sm dark:text-ink-dark/75"
			>
				Voice
			</label>
			<select
				id="tts-voice"
				value={value}
				onChange={(e) => onChange(e.target.value)}
				className={`${INPUT_CLASS} dark:bg-canvas-dark`}
			>
				<option value="">Default</option>
				{options.map((opt) => (
					<option key={opt.value} value={opt.value}>
						{opt.label}
					</option>
				))}
			</select>
		</div>
	);
}

const ENGINE_HINTS: Record<TTSEngine, string> = {
	browser:
		"Uses the voices built into your browser and OS. Instant, offline, no setup.",
	kokoro:
		"Kokoro runs entirely in your browser — the model (~80 MB) is downloaded once and cached. No data leaves your device.",
	openai:
		"Works with OpenAI or any OpenAI-compatible server (set a custom endpoint for a local one, e.g. kokoro-fastapi). Entry text is sent to that server.",
	elevenlabs:
		"Uses the ElevenLabs API. Entry text is sent to ElevenLabs to generate audio.",
};

function ReadAloudSection({
	tts,
	setTts,
}: {
	tts: TTSSettings;
	setTts: (patch: Partial<TTSSettings>) => void;
}) {
	const browserVoices = useBrowserVoices();
	const isApi = tts.engine === "openai" || tts.engine === "elevenlabs";

	return (
		<Section title="Read aloud">
			<Segmented
				label="Engine"
				value={tts.engine}
				options={[
					{ value: "browser", label: "Browser" },
					{ value: "kokoro", label: "Kokoro" },
					{ value: "openai", label: "OpenAI" },
					{ value: "elevenlabs", label: "ElevenLabs" },
				]}
				onChange={(engine) => setTts({ engine, voice: "" })}
			/>
			<p className="text-ink/50 text-sm dark:text-ink-dark/50">
				{ENGINE_HINTS[tts.engine]}
			</p>

			{tts.engine === "browser" && (
				<VoiceSelect
					value={tts.voice}
					options={browserVoices.map((v) => ({
						value: v.voiceURI,
						label: `${v.name} — ${v.lang}`,
					}))}
					onChange={(voice) => setTts({ voice })}
				/>
			)}
			{tts.engine === "kokoro" && (
				<VoiceSelect
					value={tts.voice}
					options={[...KOKORO_VOICES]}
					onChange={(voice) => setTts({ voice })}
				/>
			)}
			{isApi && (
				<>
					<InputRow
						label="API key"
						type="password"
						value={tts.apiKey}
						onChange={(apiKey) => setTts({ apiKey })}
					/>
					<InputRow
						label="Voice"
						value={tts.voice}
						placeholder={tts.engine === "openai" ? "alloy" : "voice id"}
						onChange={(voice) => setTts({ voice })}
					/>
					<InputRow
						label="Model"
						value={tts.model}
						placeholder={
							tts.engine === "openai"
								? "gpt-4o-mini-tts"
								: "eleven_multilingual_v2"
						}
						onChange={(model) => setTts({ model })}
					/>
					{tts.engine === "openai" && (
						<InputRow
							label="Endpoint"
							value={tts.baseUrl}
							placeholder="https://api.openai.com/v1"
							onChange={(baseUrl) => setTts({ baseUrl })}
						/>
					)}
					<p className="text-ink/50 text-sm dark:text-ink-dark/50">
						Your key is stored only in this browser's IndexedDB and sent only to
						the endpoint above.
					</p>
				</>
			)}

			<div className="flex items-center justify-between gap-4">
				<label
					htmlFor="tts-rate"
					className="text-ink/75 text-sm dark:text-ink-dark/75"
				>
					Speed — {tts.rate.toFixed(2)}×
				</label>
				<input
					id="tts-rate"
					type="range"
					min={0.5}
					max={2}
					step={0.05}
					value={tts.rate}
					onChange={(e) => setTts({ rate: Number(e.target.value) })}
					className="w-40 accent-ink dark:accent-ink-dark"
				/>
			</div>
		</Section>
	);
}

function SettingsPage() {
	const settings = useSettings();
	const fileRef = useRef<HTMLInputElement>(null);
	const [importStatus, setImportStatus] = useState<string | null>(null);

	const set = (patch: SettingsPatch) => void saveSettings(patch);
	const setTts = (patch: Partial<TTSSettings>) => set({ tts: patch });

	const onExport = async () => {
		downloadBackup(await exportBackup());
	};

	const onImportFile = async (file: File) => {
		try {
			const applied = await importBackup(parseBackup(await file.text()));
			setImportStatus(
				`Imported ${applied} ${applied === 1 ? "entry" : "entries"}.`,
			);
		} catch (err) {
			setImportStatus(
				err instanceof Error ? err.message : "Import failed — invalid file.",
			);
		}
	};

	return (
		<>
			<TopBar />
			<main className="mx-auto w-full max-w-2xl px-6 pt-28 pb-24">
				<h1 className="mb-8 font-semibold text-ink/80 text-xl tracking-tight dark:text-ink-dark/80">
					Settings
				</h1>

				<Section title="Appearance">
					<Segmented
						label="Theme"
						value={settings.theme}
						options={[
							{ value: "light", label: "Light" },
							{ value: "system", label: "System" },
							{ value: "dark", label: "Dark" },
						]}
						onChange={(theme) => set({ theme })}
					/>
					<Segmented
						label="Font"
						value={settings.font}
						options={[
							{ value: "sans", label: "Sans" },
							{ value: "serif", label: "Serif" },
							{ value: "mono", label: "Mono" },
						]}
						onChange={(font) => set({ font })}
					/>
					<div className="flex items-center justify-between gap-4">
						<label
							htmlFor="font-size"
							className="text-ink/75 text-sm dark:text-ink-dark/75"
						>
							Text size — {settings.fontSize}px
						</label>
						<input
							id="font-size"
							type="range"
							min={14}
							max={24}
							step={1}
							value={settings.fontSize}
							onChange={(e) => set({ fontSize: Number(e.target.value) })}
							className="w-40 accent-ink dark:accent-ink-dark"
						/>
					</div>
				</Section>

				<ReadAloudSection tts={settings.tts} setTts={setTts} />

				<Section title="Your data">
					<p className="text-ink/50 text-sm dark:text-ink-dark/50">
						Everything lives in your browser (IndexedDB). Nothing is uploaded
						anywhere. Export regularly if these words matter to you.
					</p>
					<div className="flex gap-2">
						<button
							type="button"
							onClick={() => void onExport()}
							className="rounded-xl bg-ink px-4 py-2 font-medium text-canvas text-sm transition-opacity hover:opacity-85 dark:bg-ink-dark dark:text-canvas-dark"
						>
							Export backup
						</button>
						<button
							type="button"
							onClick={() => fileRef.current?.click()}
							className="rounded-xl border border-ink/15 px-4 py-2 font-medium text-ink/75 text-sm transition-colors hover:bg-ink/5 dark:border-ink-dark/20 dark:text-ink-dark/75 dark:hover:bg-ink-dark/8"
						>
							Import backup
						</button>
						<input
							ref={fileRef}
							type="file"
							accept="application/json"
							className="hidden"
							onChange={(e) => {
								const file = e.target.files?.[0];
								if (file) void onImportFile(file);
								e.target.value = "";
							}}
						/>
					</div>
					{importStatus && (
						<output className="block text-ink/60 text-sm dark:text-ink-dark/60">
							{importStatus}
						</output>
					)}
				</Section>
			</main>
		</>
	);
}
