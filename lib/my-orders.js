import { api, apiFetch } from "./api"

// The orders of this browser. Only what opens them is kept: the number, a key that fits that one
// order, and the time. Who ordered, what and where to is always asked from the API, which checks
// the key. Nothing here says anything about the shopper, and a changed number opens nothing.
const KEY = 'yetiwize_orders'
const MOST = 50

export function savedOrders() {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY))
        return Array.isArray(saved) ? saved.filter((entry) => typeof entry?.number === 'string' && typeof entry.key === 'string') : []
    } catch {
        return []
    }
}

function save(orders) {
    try {
        localStorage.setItem(KEY, JSON.stringify(orders.slice(0, MOST)))
    } catch {
        // Without storage the link in the email still opens the order.
    }
}

export function rememberOrder({ number, key, createdAt }) {
    save([{ number, key, placedAt: createdAt ?? new Date().toISOString() }, ...savedOrders().filter((entry) => entry.number !== number)])
}
export const forgetOrder = (number) => save(savedOrders().filter((entry) => entry.number !== number))

export const keyOf = (number) => savedOrders().find((entry) => entry.number === number)?.key

// Requests about one order: trackOrder('YW-…', key)('/orders/<id>/cancel', { method: 'PATCH' }).
export const trackOrder = (number, key) => (path = '', options) => api(`/api/track/${encodeURIComponent(number)}${path}`, { ...options, headers: { 'X-Order-Key': key } })

export const loadOrders = async (orders) => orders.length ? (await api('/api/track', { method: 'POST', body: { orders: orders.map(({ number, key }) => ({ number, key })) } })).orders : []

export async function downloadInvoice(number, key) {
    const res = await apiFetch(`/api/track/${encodeURIComponent(number)}/invoice`, { headers: { 'X-Order-Key': key } })
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Could not get the invoice')
    const url = URL.createObjectURL(await res.blob())
    const link = Object.assign(document.createElement('a'), { href: url, download: `invoice-${number}.pdf` })
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
