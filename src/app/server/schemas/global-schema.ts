export interface ApiResponse<T = unknown> {
	code: number;
	message: string;
	data: T | null;
}

export function success<T>(data: T, message = "OK"): ApiResponse<T> {
	return { code: 200, message, data };
}

export function fail(code: number, message: string): ApiResponse<null> {
	return { code, message, data: null };
}
