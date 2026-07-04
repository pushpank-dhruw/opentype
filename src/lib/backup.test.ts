import { describe, expect, it } from "vitest";

import { parseBackup } from "./backup";
import type { JournalEntry } from "./types";

const entry = (over: Partial<JournalEntry> = {}): JournalEntry => ({
	id: "e1",
	title: "Test",
	contentJSON: "{}",
	contentText: "Test",
	createdAt: 1,
	updatedAt: 2,
	wordCount: 1,
	...over,
});

describe("parseBackup", () => {
	it("round-trips a valid backup", () => {
		const parsed = parseBackup(
			JSON.stringify({
				app: "opentype",
				version: 1,
				exportedAt: 123,
				entries: [entry()],
			}),
		);
		expect(parsed.entries).toHaveLength(1);
		expect(parsed.entries[0]?.id).toBe("e1");
		expect(parsed.exportedAt).toBe(123);
	});

	it("rejects files from other apps", () => {
		expect(() =>
			parseBackup(JSON.stringify({ app: "other", entries: [] })),
		).toThrow(/not a valid/i);
	});

	it("rejects files without an entries array", () => {
		expect(() => parseBackup(JSON.stringify({ app: "opentype" }))).toThrow();
	});

	it("throws on malformed JSON", () => {
		expect(() => parseBackup("{nope")).toThrow();
	});

	it("filters out malformed entries", () => {
		const parsed = parseBackup(
			JSON.stringify({
				app: "opentype",
				entries: [entry(), { id: 42 }, null, { id: "ok-but-empty" }],
			}),
		);
		expect(parsed.entries).toHaveLength(1);
	});
});
