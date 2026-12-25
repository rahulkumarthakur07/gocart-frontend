// The confirmed phone number of a checkout, and what was typed next to it. It is kept in this tab
// only, until the order is placed, so a reload or a failed order does not start again. The API
// decides whether the number still counts.
const KEY = 'gocart_checkout'
const KEEP = 30 * 60_000

// { id, phone, verified, until, resendAt, form }, or null. `until` can be over: the form still counts.
export function savedCheckout() {
    try {
        const saved = JSON.parse(sessionStorage.getItem(KEY))
        return saved?.phone && saved.until + KEEP > Date.now() ? saved : null
    } catch {
        return null
    }
}

export function saveCheckout(checkout) {
    try {
        if (checkout) sessionStorage.setItem(KEY, JSON.stringify(checkout))
        else sessionStorage.removeItem(KEY)
    } catch {
        // Without storage a reload asks again.
    }
}

// A request that got no answer has no status.
export const checkoutError = (error) => error.status ? error.message : 'No connection. Your cart is saved. Check your internet and try again.'

// The cart someone came from, to go back to. Only the marketplace's and a store's.
export const checkoutPath = (cartPath = '/cart') => cartPath === '/cart' ? '/checkout' : `/checkout?back=${encodeURIComponent(cartPath)}`
export const cartPathOf = (back) => /^\/b\/[\w-]+(\/|\?|$)/.test(back ?? '') ? back : '/cart'
// The store whose cart that was.
export const storeSlugOf = (cartPath) => cartPath.match(/^\/b\/([\w-]+)/)?.[1]
