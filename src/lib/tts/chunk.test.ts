import { describe, expect, it } from "vitest";

import { chunkText } from "./chunk";

describe("chunkText", () => {
	it("returns empty array for empty/whitespace input", () => {
		expect(chunkText("")).toEqual([]);
		expect(chunkText("   \n\n  ")).toEqual([]);
	});

	it("keeps a short text as a single chunk", () => {
		expect(chunkText("Hello world. How are you?")).toEqual([
			"Hello world. How are you?",
		]);
	});

	it("splits on sentence boundaries when over the limit", () => {
		const chunks = chunkText("One two three. Four five six! Seven eight?", 20);
		expect(chunks).toEqual([
			"One two three.",
			"Four five six!",
			"Seven eight?",
		]);
	});

	it("packs multiple sentences into one chunk when they fit", () => {
		const chunks = chunkText("Aa. Bb. Cc. Dd.", 8);
		expect(chunks).toEqual(["Aa. Bb.", "Cc. Dd."]);
	});

	it("treats newlines as boundaries", () => {
		expect(chunkText("line one\nline two", 10)).toEqual([
			"line one",
			"line two",
		]);
	});

	it("hard-splits an overlong sentence at word boundaries", () => {
		const chunks = chunkText(
			"aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj",
			12,
		);
		expect(chunks.every((c) => c.length <= 12)).toBe(true);
		expect(chunks.join(" ")).toBe(
			"aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj",
		);
	});

	it("slices a single word longer than the limit", () => {
		const chunks = chunkText("a".repeat(25), 10);
		expect(chunks).toEqual(["a".repeat(10), "a".repeat(10), "a".repeat(5)]);
	});

	it("never exceeds maxLength", () => {
		const text = `${"word ".repeat(200)}${"x".repeat(500)} end.`;
		for (const chunk of chunkText(text, 280)) {
			expect(chunk.length).toBeLessThanOrEqual(280);
		}
	});
});
