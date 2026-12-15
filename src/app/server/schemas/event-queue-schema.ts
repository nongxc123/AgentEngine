/** 事件队列 */
export interface EventQueue<T> {
	push(item: T): void;
	close(): void;
	iterate(): AsyncIterable<T>;
}
