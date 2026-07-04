import { describe, expect, it } from "vitest";

import { countWords, deriveTitle } from "./entries";

describe("deriveTitle", () => {
	it("uses the first non-empty line", () => {
		expect(deriveTitle("\n\n  \nDear diary\nmore text")).toBe("Dear diary");
	});

	it("falls back for empty content", () => {
		expect(deriveTitle("")).toBe("Untitled entry");
		expect(deriveTitle("  \n \n")).toBe("Untitled entry");
	});

	it("truncates long lines to 80 chars with ellipsis", () => {
		const title = deriveTitle("z".repeat(120));
		expect(title).toHaveLength(80);
		expect(title.endsWith("…")).toBe(true);
	});
});

describe("countWords", () => {
	it("counts whitespace-separated words", () => {
		expect(countWords("one two  three\nfour")).toBe(4);
	});

	it("returns 0 for empty text", () => {
		expect(countWords("")).toBe(0);
		expect(countWords("   ")).toBe(0);
	});
});
