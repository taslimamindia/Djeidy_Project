export const API_BASE_URL =
	import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

// ---- Types utilitaires ----

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type QueryValue = string | number | boolean | null | undefined
export type QueryParams = Record<string, QueryValue>

export type ResponseType =
	| 'json'
	| 'text'
	| 'blob'
	| 'arrayBuffer'
	| 'response'

export interface ApiRequestOptions<TBody = unknown> {
	/** Request body: JSON object, string, FormData, Blob, etc. */
	body?: TBody
	/** Query parameters to be appended to the URL. */
	query?: QueryParams | URLSearchParams
	/** Additional HTTP headers. */
	headers?: Record<string, string>
	/** Abort signal (AbortController) to cancel ongoing requests. */
	signal?: AbortSignal
	/** Do not attach the Bearer token even if it exists. */
	skipAuth?: boolean
	/** Expected response type. Defaults to 'json'. */
	responseType?: ResponseType
}

export interface ApiClientConfig {
	/** Base URL of the API (e.g. https://api.example.com). */
	baseUrl: string
	/** Function to read the JWT token in a centralized way. */
	getToken?: () => string | null
	/** Prefix for auth routes (used to avoid redirect loops). */
	authPathPrefix?: string
	/** Callback invoked on HTTP 401 to handle logout / redirect. */
	onUnauthorized?: (response: Response, path: string) => void | Promise<void>
}

export class HttpError extends Error {
	status: number
	statusText: string
	body: unknown

	constructor(message: string, status: number, statusText: string, body: unknown) {
		super(message)
		this.name = 'HttpError'
		this.status = status
		this.statusText = statusText
		this.body = body
	}
}

function getStoredToken(): string | null {
	try {
		return localStorage.getItem('access_token')
	} catch {
		return null
	}
}

// ---- Helpers internes ----

function isFormData(value: unknown): value is FormData {
	return typeof FormData !== 'undefined' && value instanceof FormData
}

function isBlobLike(value: unknown): value is Blob {
	return typeof Blob !== 'undefined' && value instanceof Blob
}

function buildUrl(baseUrl: string, path: string, query?: QueryParams | URLSearchParams): string {
	const base = baseUrl.replace(/\/$/, '')
	const cleanPath = path.startsWith('/') ? path : `/${path}`
	const url = new URL(base + cleanPath)

	if (query) {
		if (query instanceof URLSearchParams) {
			query.forEach((v, k) => {
				url.searchParams.append(k, v)
			})
		} else {
			Object.entries(query).forEach(([key, value]) => {
				if (value === undefined || value === null) return
				url.searchParams.append(key, String(value))
			})
		}
	}

	return url.toString()
}

async function parseResponse<T>(res: Response, responseType: ResponseType): Promise<T> {
	switch (responseType) {
		case 'text':
			return (await res.text()) as unknown as T
		case 'blob':
			return (await res.blob()) as unknown as T
		case 'arrayBuffer':
			return (await res.arrayBuffer()) as unknown as T
		case 'response':
			return res as unknown as T
		case 'json':
		default:
			// Some 204/205 responses do not have a body
			const text = await res.text()
			if (!text) return undefined as unknown as T
			try {
				return JSON.parse(text) as T
			} catch {
				// If it is not valid JSON, return the raw string
				return text as unknown as T
			}
	}
}

async function buildHttpError(res: Response, path: string): Promise<HttpError> {
	let body: unknown = null
	try {
		const text = await res.text()
		try {
			body = text ? JSON.parse(text) : null
		} catch {
			body = text
		}
	} catch {
		body = null
	}

	const message = `${res.status} ${res.statusText || 'Error'} for ${path}`
	return new HttpError(message, res.status, res.statusText, body)
}

// ---- ApiClient générique ----

export class ApiClient {
	private baseUrl: string
	private getToken?: () => string | null
	private authPathPrefix: string
	private onUnauthorized?: (response: Response, path: string) => void | Promise<void>

	constructor(config: ApiClientConfig) {
		this.baseUrl = config.baseUrl
		this.getToken = config.getToken
		this.authPathPrefix = config.authPathPrefix ?? '/auth'
		this.onUnauthorized = config.onUnauthorized ?? this.defaultOnUnauthorized

		if (import.meta.env.MODE === 'production' && this.baseUrl.startsWith('http://')) {
			// Warn in console if API is not using HTTPS in production
			// (security best practice, but does not block execution).
			console.warn('[ApiClient] API_BASE_URL should use HTTPS in production.')
		}
	}

	/**
	 * Low-level method to perform an arbitrary HTTP request.
	 * Higher-level services can call this directly or use the REST helpers.
	 */
	async request<TResponse = unknown, TBody = unknown>(
		method: HttpMethod,
		path: string,
		options: ApiRequestOptions<TBody> = {}
	): Promise<TResponse> {
		const { body, query, headers: rawHeaders, signal, skipAuth, responseType = 'json' } = options

		const url = buildUrl(this.baseUrl, path, query)
		const headers = new Headers(rawHeaders ?? {})

		// Securely attach the token if available
		if (!skipAuth && this.getToken) {
			const token = this.getToken()
			if (token) {
				headers.set('Authorization', `Bearer ${token}`)
			}
		}

		let bodyToSend: BodyInit | undefined
		const upperMethod = method.toUpperCase() as HttpMethod

		if (body != null && upperMethod !== 'GET') {
			if (isFormData(body) || isBlobLike(body) || body instanceof ArrayBuffer) {
				// FormData / Blob / ArrayBuffer -> let the browser set Content-Type
				bodyToSend = body as unknown as BodyInit
			} else if (typeof body === 'string') {
				if (!headers.has('Content-Type')) {
					headers.set('Content-Type', 'text/plain;charset=UTF-8')
				}
				bodyToSend = body
			} else {
				if (!headers.has('Content-Type')) {
					headers.set('Content-Type', 'application/json')
				}
				bodyToSend = JSON.stringify(body)
			}
		}

		const res = await fetch(url, {
			method: upperMethod,
			headers,
			body: bodyToSend,
			signal,
		})

		const isAuthPath = path.startsWith(this.authPathPrefix)
		if (res.status === 401 && !isAuthPath && this.onUnauthorized) {
			await this.onUnauthorized(res, path)
		}

		if (!res.ok) {
			throw await buildHttpError(res, path)
		}

		return parseResponse<TResponse>(res, responseType)
	}

	// ---- Helpers REST typés ----

	get<TResponse = unknown>(path: string, options?: Omit<ApiRequestOptions<never>, 'body'>): Promise<TResponse> {
		return this.request<TResponse, never>('GET', path, options as ApiRequestOptions<never>)
	}

	delete<TResponse = unknown>(
		path: string,
		options?: Omit<ApiRequestOptions<never>, 'body'>
	): Promise<TResponse> {
		return this.request<TResponse, never>('DELETE', path, options as ApiRequestOptions<never>)
	}

	/** POST request with JSON body by default. */
	post<TResponse = unknown, TBody = unknown>(
		path: string,
		body?: TBody,
		options?: Omit<ApiRequestOptions<TBody>, 'body'>
	): Promise<TResponse> {
		return this.request<TResponse, TBody>('POST', path, { ...options, body })
	}

	/** PUT request with JSON body by default. */
	put<TResponse = unknown, TBody = unknown>(
		path: string,
		body?: TBody,
		options?: Omit<ApiRequestOptions<TBody>, 'body'>
	): Promise<TResponse> {
		return this.request<TResponse, TBody>('PUT', path, { ...options, body })
	}

	/** PATCH request with JSON body by default. */
	patch<TResponse = unknown, TBody = unknown>(
		path: string,
		body?: TBody,
		options?: Omit<ApiRequestOptions<TBody>, 'body'>
	): Promise<TResponse> {
		return this.request<TResponse, TBody>('PATCH', path, { ...options, body })
	}

	/**
	 * Send multipart data (FormData) for file uploads.
	 * Example: apiClient.postForm('/upload', formData)
	 */
	postForm<TResponse = unknown>(
		path: string,
		formData: FormData,
		options?: Omit<ApiRequestOptions<FormData>, 'body'>
	): Promise<TResponse> {
		return this.request<TResponse, FormData>('POST', path, { ...options, body: formData })
	}

	putForm<TResponse = unknown>(
		path: string,
		formData: FormData,
		options?: Omit<ApiRequestOptions<FormData>, 'body'>
	): Promise<TResponse> {
		return this.request<TResponse, FormData>('PUT', path, { ...options, body: formData })
	}

	/**
	 * Download a Blob (file, image, etc.).
	 */
	downloadBlob(path: string, options?: Omit<ApiRequestOptions<never>, 'body' | 'responseType'>): Promise<Blob> {
		return this.request<Blob, never>('GET', path, {
			...(options as ApiRequestOptions<never>),
			responseType: 'blob',
		})
	}

	private async defaultOnUnauthorized(_response: Response, _path: string): Promise<void> {
		// Default strategy: clear token + global event + redirect to /auth
		try {
			localStorage.removeItem('access_token')
		} catch {
			// ignore storage errors
		}

		try {
			if (typeof window !== 'undefined') {
				try {
					window.dispatchEvent(new Event('auth-changed'))
				} catch {
					// ignore dispatch errors
				}

				const currentPath = window.location?.pathname ?? ''
				const isOnAuth = currentPath.startsWith(this.authPathPrefix)
				if (!isOnAuth) {
					window.location.assign(this.authPathPrefix)
				}
			}
		} catch {
			// ignore
		}
	}
}

// ---- Instance centrale prête à l'emploi ----

export const apiClient = new ApiClient({
	baseUrl: API_BASE_URL,
	getToken: getStoredToken,
	authPathPrefix: '/auth',
})

// Helpers de haut niveau inspirés du code initial (faciles à utiliser dans les services)

export function getJson<T>(
	path: string,
	options?: Omit<ApiRequestOptions<never>, 'body' | 'responseType'>
): Promise<T> {
	return apiClient.get<T>(path, options)
}

export function postJson<T, B = unknown>(
	path: string,
	body?: B,
	options?: Omit<ApiRequestOptions<B>, 'body' | 'responseType'>
): Promise<T> {
	return apiClient.post<T, B>(path, body as B, options)
}

export function patchJson<T, B = unknown>(
	path: string,
	body?: B,
	options?: Omit<ApiRequestOptions<B>, 'body' | 'responseType'>
): Promise<T> {
	return apiClient.patch<T, B>(path, body as B, options)
}

export function deleteJson<T = void>(
	path: string,
	options?: Omit<ApiRequestOptions<never>, 'body' | 'responseType'>
): Promise<T> {
	return apiClient.delete<T>(path, options)
}

export function uploadForm<T>(
	path: string,
	formData: FormData,
	options?: Omit<ApiRequestOptions<FormData>, 'body' | 'responseType'>
): Promise<T> {
	return apiClient.postForm<T>(path, formData, options)
}

export function downloadFile(
	path: string,
	options?: Omit<ApiRequestOptions<never>, 'body' | 'responseType'>
): Promise<Blob> {
	return apiClient.downloadBlob(path, options)
}