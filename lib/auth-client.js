import { api } from './api'
import { isOpen } from './store-status'

const TOKEN_KEY = 'gocart_token'
const USER_KEY = 'gocart_user'
// The admin's own session, while they work in the store of a vendor.
const ADMIN_KEY = 'gocart_admin'

export function saveSession({ token, user }) {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    window.dispatchEvent(new Event('gocart-auth'))
}

export function clearSession() {
    localStorage.removeItem(ADMIN_KEY)
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    window.dispatchEvent(new Event('gocart-auth'))
}

export function getToken() {
    if (typeof window === 'undefined') return null
    return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser() {
    if (typeof window === 'undefined') return null
    try {
        return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
    } catch {
        return null
    }
}

// { token, user, impersonation } while an admin works in a store, else null.
export function getImpersonation() {
    if (typeof window === 'undefined') return null
    try {
        return JSON.parse(localStorage.getItem(ADMIN_KEY) || 'null')
    } catch {
        return null
    }
}

// data is the answer of /api/admin/stores/:id/impersonate. The admin's session waits beside it.
export function startImpersonation({ token, user, impersonation }) {
    localStorage.setItem(ADMIN_KEY, JSON.stringify({ token: getToken(), user: getStoredUser(), impersonation }))
    saveSession({ token, user })
}

// Brings the admin's session back. over: the API has ended the other one already. Resolves to false
// if the API could not be told: the session then ends by itself within the hour.
export async function endImpersonation({ over } = {}) {
    const admin = getImpersonation()
    if (!admin) return true
    localStorage.removeItem(ADMIN_KEY)
    saveSession(admin)
    if (over) return true
    return api(`/api/admin/impersonations/${admin.impersonation.id}/end`, { method: 'POST', token: admin.token }).then(() => true, () => false)
}

// The stored user can be out of date (a store gets approved, a role changes), so
// protected pages ask the API who is signed in. Returns null when nobody is.
export async function fetchCurrentUser() {
    if (!getToken()) return null
    try {
        const { user } = await api('/api/auth/me')
        localStorage.setItem(USER_KEY, JSON.stringify(user))
        return user
    } catch (error) {
        if (error.status !== 401) throw error
        if (getImpersonation()) {
            await endImpersonation({ over: true })
            window.location.assign('/admin/stores')
            // The page is on its way out.
            return new Promise(() => {})
        }
        clearSession()
        return null
    }
}

export function homePathFor(user) {
    if (user?.role === 'ADMIN') return '/admin'
    if (user?.role === 'VENDOR' || user?.staff) return '/store'
    return '/orders'
}

// The sign-in page that returns to the current one, with its filters.
export const loginPath = () => `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`

// The sign-in page for somebody who chose to sign in. A shopper comes back to this page, a seller
// goes to the dashboard: `next` would bring both back.
export function signInPath() {
    const { pathname, search } = window.location
    if (pathname === '/login') return '/login' + search
    return pathname === '/' ? '/login' : `/login?from=${encodeURIComponent(pathname + search)}`
}

// Carries ?next= along to the next sign-in step, e.g. from register to the code page.
export function nextQuery() {
    const next = new URLSearchParams(window.location.search).get('next')
    return next ? `&next=${encodeURIComponent(next)}` : ''
}

// Where to go once signed in. `navigate` is from useNavigate().
export function redirectAfterAuth(user, navigate) {
    // ?next=/cart returns the shopper to where they were. Only paths on this site are followed.
    const query = new URLSearchParams(window.location.search)
    const isHere = (path) => path && /^\/(?![\/\\])/.test(path)
    const next = query.get('next')
    if (isHere(next)) {
        navigate(next)
        return
    }
    if (user?.role === 'ADMIN') {
        navigate('/admin')
        return
    }
    const store = user?.role === 'VENDOR' ? user.store : user?.staff?.store
    if (isOpen(store)) {
        navigate('/store')
        return
    }
    const from = query.get('from')
    navigate(isHere(from) ? from : '/')
}
