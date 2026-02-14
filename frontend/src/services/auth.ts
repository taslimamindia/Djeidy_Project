import { getJson, postJson, patchJson } from './api'

const ACCESS_TOKEN_KEY = 'access_token'
const REDIRECT_PATH_KEY = 'redirect_path'

export interface LoginCredentials {
	username: string
	password: string
}

export interface LoginResponse {
	access_token: string
	token_type: string
}

export interface CurrentUser {
	id: number
	username: string
	email: string
	firstname: string
	lastname: string
	is_active: boolean
	is_superuser: boolean
	is_first_login: boolean
	roles: { id: number; name: string }[]
}

export type UpdateMePayload = Partial<CurrentUser> & {
	password?: string
	is_first_login?: boolean
}

let cachedUser: CurrentUser | null | undefined
let verifyPromise: Promise<CurrentUser | null> | null = null

export async function updateMe(data: UpdateMePayload): Promise<CurrentUser> {
	const user = await patchJson<CurrentUser, UpdateMePayload>('/users/me', data)
	cachedUser = user
	return user
}

export function getStoredToken(): string | null {
	try {
		return localStorage.getItem(ACCESS_TOKEN_KEY)
	} catch {
		return null
	}
}

export function storeToken(token: string): void {
	try {
		localStorage.setItem(ACCESS_TOKEN_KEY, token)
		window.dispatchEvent(new Event('auth-changed'))
	} catch {
		// ignore
	}
}

export function clearToken(): void {
	try {
		localStorage.removeItem(ACCESS_TOKEN_KEY)
		cachedUser = null
		verifyPromise = null
		window.dispatchEvent(new Event('auth-changed'))
	} catch {
		// ignore
	}
}

export function rememberRedirectPath(path: string): void {
	try {
		sessionStorage.setItem(REDIRECT_PATH_KEY, path)
	} catch {
		// ignore
	}
}

export function consumeRedirectPath(defaultPath = '/'): string {
	try {
		const path = sessionStorage.getItem(REDIRECT_PATH_KEY)
		if (path) {
			sessionStorage.removeItem(REDIRECT_PATH_KEY)
			return path
		}
	} catch {
		// ignore
	}
	return defaultPath
}

export function hasToken(): boolean {
	return !!getStoredToken()
}

export async function login(credentials: LoginCredentials): Promise<CurrentUser> {
	const formData = new FormData()
	formData.append('username', credentials.username) // In FastAPI Users, this is usually the email
	formData.append('password', credentials.password)

	const data = await postJson<LoginResponse, FormData>('/auth/login', formData, {
		skipAuth: true,
	})

	storeToken(data.access_token)
	// Vérifie l'utilisateur après connexion pour avoir ses infos et vérifier le token
	const user = await getCurrentUser(true)
	if (!user) {
		throw new Error("Impossible de récupérer les informations de l'utilisateur")
	}
	return user
}

export async function logout(): Promise<void> {
	try {
		await postJson<unknown, undefined>('/auth/logout', undefined)
	} catch {
		// on ignore les erreurs de logout serveur, on nettoie côté client quoi qu'il arrive
	} finally {
		clearToken()
	}
}

export async function getCurrentUser(forceRefresh = false): Promise<CurrentUser | null> {
	if (!hasToken()) {
		cachedUser = null
		verifyPromise = null
		return null
	}

	if (!forceRefresh && cachedUser !== undefined && cachedUser !== null) {
		return cachedUser
	}

	if (!forceRefresh && verifyPromise) {
		return verifyPromise
	}

	verifyPromise = (async () => {
		try {
			const user = await getJson<CurrentUser>('/auth/verify')
			cachedUser = user
			return user
		} catch (error: unknown) {
			cachedUser = null
			clearToken()
			return null
		} finally {
			verifyPromise = null
		}
	})()

	return verifyPromise
}

export async function ensureAuthenticated(): Promise<CurrentUser | null> {
	return getCurrentUser()
}

export async function firstLoginResetByIdentifier(identifier: string, newPassword: string): Promise<void> {
	await postJson<
		{ detail: string },
		{ identifier: string; new_password: string }
	>(
		'/auth/first-login-reset',
		{ identifier, new_password: newPassword },
		{ skipAuth: true },
	)
}

export async function checkFirstLoginByIdentifier(identifier: string): Promise<void> {
	await postJson<
		{ detail: string },
		{ identifier: string }
	>(
		'/auth/first-login-check',
		{ identifier },
		{ skipAuth: true },
	)
}
