const SENTENCE_BOUNDARY = /(?<=[.!?…])\s+|\n+/;

/**
 * Split text into speakable chunks along sentence boundaries.
 *
 * Browser speech synthesis silently dies on very long utterances and
 * audio APIs have input limits, so everything goes through this first.
 */
export function chunkText(text: string, maxLength = 280): string[] {
	const sentences = text
		.split(SENTENCE_BOUNDARY)
		.map((s) => s.trim())
		.filter(Boolean);

	const chunks: string[] = [];
	let current = "";

	for (const sentence of sentences) {
		const parts =
			sentence.length > maxLength ? hardSplit(sentence, maxLength) : [sentence];
		for (const part of parts) {
			if (!current) {
				current = part;
			} else if (current.length + part.length + 1 <= maxLength) {
				current += ` ${part}`;
			} else {
				chunks.push(current);
				current = part;
			}
		}
	}
	if (current) chunks.push(current);
	return chunks;
}

/** Break a single overlong sentence at word boundaries (or mid-word if forced). */
function hardSplit(sentence: string, maxLength: number): string[] {
	const parts: string[] = [];
	let current = "";
	for (const word of sentence.split(/\s+/)) {
		// A single word longer than the limit gets sliced outright.
		if (word.length > maxLength) {
			if (current) {
				parts.push(current);
				current = "";
			}
			for (let i = 0; i < word.length; i += maxLength) {
				parts.push(word.slice(i, i + maxLength));
			}
			continue;
		}
		if (!current) {
			current = word;
		} else if (current.length + word.length + 1 <= maxLength) {
			current += ` ${word}`;
		} else {
			parts.push(current);
			current = word;
		}
	}
	if (current) parts.push(current);
	return parts;
}
