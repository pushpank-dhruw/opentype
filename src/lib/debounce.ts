export interface Debounced<Args extends unknown[]> {
	(...args: Args): void;
	/** Run the pending call immediately, if any. */
	flush: () => void;
	cancel: () => void;
}

export function debounce<Args extends unknown[]>(
	fn: (...args: Args) => void,
	wait: number,
): Debounced<Args> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let pending: Args | undefined;

	const debounced = (...args: Args) => {
		pending = args;
		if (timer) clearTimeout(timer);
		timer = setTimeout(() => {
			timer = undefined;
			if (pending) {
				const args2 = pending;
				pending = undefined;
				fn(...args2);
			}
		}, wait);
	};

	debounced.flush = () => {
		if (timer) clearTimeout(timer);
		timer = undefined;
		if (pending) {
			const args = pending;
			pending = undefined;
			fn(...args);
		}
	};

	debounced.cancel = () => {
		if (timer) clearTimeout(timer);
		timer = undefined;
		pending = undefined;
	};

	return debounced;
}
