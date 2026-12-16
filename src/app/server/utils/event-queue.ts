import type { EventQueue } from "../schemas/event-queue-schema.js";

/** 创建事件队列 */
export function createEventQueue<T>(): EventQueue<T> {
	// 队列
	const buffer: T[] = [];
	// 本轮完成标志
	let closed = false;
	// 等待的消费者
	let wake: (() => void) | undefined;

	/** 通知消费 */
	function notify() {
		// 取消费者
		const resolve = wake;
		// 先置空
		wake = undefined;
		// 消费
		resolve?.();
	}

	return {
		/** 生产数据入队 */
		push(item) {
			if (closed) {
				return;
			}
			// 生产小批
			buffer.push(item);
			// 通知消费
			notify();
		},
		/** 队列关闭 */
		close() {
			if (closed) {
				return;
			}
			// 关闭前，需要消费完队列的数据，才关闭
			closed = true;
			// 走一次消费
			notify();
		},
		/** 消费迭代器 */
		async *iterate() {
			// 轮询，不停监听队列
			while (true) {
				// 如果队列不为空，出队
				if (buffer.length > 0) {
					yield buffer.shift() as T;
					continue;
				}
				
				// 如果生产完成，退出监听
				if (closed) {
					return;
				}

				// 如果队列为空，先挂起，等待通知
				await new Promise<void>((resolve) => {
					wake = resolve;
				});
			}
		},
	};
}
