const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(
    /\/$/,
    '',
)

/** e.g. https://api.yetiwize.com/health */
export function getApiHealthUrl() {
    return `${API_URL}/health`
}

export async function fetchApiHealth() {
    const res = await fetch(getApiHealthUrl(), { cache: 'no-store' })
    const data = await res.json().catch(() => ({}))
    return { ok: res.ok, status: res.status, data }
}

// Called after something is saved, so that what is on the screen can load again.
const listeners = new Set()
export function onChange(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
}
// For news that did not come from this browser, such as an order.
export const announceChange = () => listeners.forEach((listener) => listener())
// These change nothing that a page has loaded.
const QUIET = /^\/api\/(cart|checkout|account\/register|visits|share-links|uploads|admin\/stores\/[^/]+\/impersonate|admin\/impersonations|vendor\/import\/\w+\/preview|track$|track\/links|track\/[^/]+\/(pay|payment)$)\b/

// A request with the sign-in of this browser, answered with the plain response.
export const apiFetch = (path, { headers, ...options } = {}) => {
    const token = localStorage.getItem('gocart_token')
    return fetch(`${API_URL}${path}`, { ...options, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers } })
}

export async function api(path, { method = 'GET', body, token, headers } = {}) {
    const authToken = token ?? (typeof window !== 'undefined' ? localStorage.getItem('gocart_token') : null)

    const res = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
            ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
        const error = new Error(data.error || 'Request failed')
        error.status = res.status
        error.data = data
        // See components/ImpersonationBanner.jsx
        if (data.reason === 'impersonation_over') window.dispatchEvent(new Event('gocart-impersonation-over'))
        throw error
    }
    if (method !== 'GET' && !QUIET.test(path)) announceChange()
    return data
}
