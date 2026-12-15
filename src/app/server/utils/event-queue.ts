import type { EventQueue } from "../schemas/event-queue-schema.js";

export function createEventQueue<T>(): EventQueue<T> {
	const buffer: T[] = [];
	let closed = false;
	let wake: (() => void) | undefined;

	function notify() {
		const resolve = wake;
		wake = undefined;
		resolve?.();
	}

	return {
		push(item) {
			if (closed) {
				return;
			}
			buffer.push(item);
			notify();
		},

		close() {
			if (closed) {
				return;
			}
			closed = true;
			notify();
		},
		async *iterate() {
			while (true) {
				if (buffer.length > 0) {
					yield buffer.shift() as T;
					continue;
				}

				if (closed) {
					return;
				}
				await new Promise<void>((resolve) => {
					wake = resolve;
				});
			}
		},
	};
}
