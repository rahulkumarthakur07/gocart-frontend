// Google Analytics of the stores. Every store has a property of its own, and every event goes to the
// one store it is about: `send_to` names it each time, and nothing goes to all of them. Google is not
// loaded before the visitor has agreed. No name, email, phone number or address is ever sent.
import { api } from "./api"

const CHOICE = 'yetiwize_cookies'
const PENDING = 'yetiwize_ga_orders'
const ID = /^G-[A-Z0-9]{6,15}$/
const TAG = 'https://www.googletagmanager.com/gtag/js?id='

// ---- What the visitor said: 'yes', 'no', or null

const listeners = new Set()
let asking = false
const tell = () => listeners.forEach((listener) => listener())
export const onConsent = (listener) => { listeners.add(listener); return () => listeners.delete(listener) }
export function cookieChoice() {
    try {
        return localStorage.getItem(CHOICE)
    } catch {
        return 'no'
    }
}
// Whether the question belongs on the screen: only once a store with Google Analytics is open.
export const isAsking = () => asking && !cookieChoice()

export function chooseCookies(choice) {
    try {
        localStorage.setItem(CHOICE, choice)
    } catch {
        // Without storage nothing is counted.
    }
    asking = false
    const events = waiting.splice(0)
    for (const id of ready) window[`ga-disable-${id}`] = choice !== 'yes'
    if (choice === 'yes') for (const args of events) send(...args)
    else for (const name of document.cookie.split(';').map((part) => part.split('=')[0].trim()).filter((name) => /^_ga/.test(name))) {
        for (const domain of ['', `; domain=.${window.location.hostname.replace(/^www\./, '')}`]) document.cookie = `${name}=; Max-Age=0; path=/${domain}`
    }
    tell()
}

// ---- Sending

const ready = new Set()
// What happened before the visitor chose. Forgotten when they say no or leave.
const waiting = []

function gtag() {
    window.dataLayer.push(arguments)
}

function load(id) {
    if (ready.has(id)) return
    if (!ready.size) {
        window.dataLayer = window.dataLayer || []
        gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })
        gtag('js', new Date())
        document.head.append(Object.assign(document.createElement('script'), { async: true, src: TAG + id }))
    }
    ready.add(id)
    gtag('config', id, { send_page_view: false, allow_google_signals: false })
}

function send(id, event, params) {
    load(id)
    gtag('event', event, { ...params, send_to: id })
}

// The Measurement ID of each store, asked once.
const ids = new Map()
export const knowMeasurementId = (storeId, id) => ids.set(storeId, Promise.resolve(id))
function idOf(storeId) {
    if (!ids.has(storeId)) {
        const asked = api(`/api/stores/analytics/ids?stores=${encodeURIComponent(storeId)}`).then((found) => found[storeId] ?? null)
        asked.catch(() => ids.delete(storeId))
        ids.set(storeId, asked)
    }
    return ids.get(storeId)
}

// The page is named without what follows ? and #: a key or a search does not leave the site.
const here = () => ({ page_location: window.location.origin + window.location.pathname, page_title: document.title })

async function track(storeId, event, params = {}) {
    if (cookieChoice() === 'no') return
    const page = here()
    try {
        const id = await idOf(storeId)
        if (!ID.test(id ?? '')) return
        const args = [id, event, { ...page, ...params }]
        if (cookieChoice() === 'yes') return send(...args)
        if (waiting.length < 30) waiting.push(args)
        asking = true
        tell()
    } catch {
        // Counting must never bother the shopper.
    }
}

// ---- The events

// What is known of the products on the pages so far, for a cart that only has their ids.
const products = new Map()
const know = (list, store) => { for (const product of list) products.set(product.id, { ...product, store: product.store ?? store }) }

const itemOf = (product, more) => ({
    item_id: product.id, item_name: product.name, item_category: product.category, price: product.price, ...more,
})
const currencyOf = (product) => product.currency?.code
const round = (value) => Math.round(value * 100) / 100
const sum = (items) => round(items.reduce((total, { price, quantity = 1 }) => total + price * quantity, 0))

// A page of a store. list is the products it shows.
export function trackStorePage(store, { list = [], name = 'Store' } = {}) {
    know(store.products ?? [], store)
    track(store.id, 'page_view')
    const shown = list.slice(0, 20)
    if (shown.length) track(store.id, 'view_item_list', { item_list_id: name.toLowerCase().replaceAll(' ', '_'), item_list_name: name, items: shown.map((product, index) => itemOf(product, { index })) })
}

export function trackProduct(product, store = product.store) {
    if (!store?.id) return
    know([product], store)
    track(store.id, 'page_view')
    track(store.id, 'view_item', { currency: currencyOf(product), value: product.price, items: [itemOf(product, { quantity: 1 })] })
}

// A click on the link to a product, wherever it is on the page.
export function trackProductLink(href) {
    const [, id] = new URL(href, window.location.href).pathname.match(/\/products?\/([^/]+)$/) || []
    const product = products.get(id)
    if (product?.store?.id) track(product.store.id, 'select_item', { items: [itemOf(product)] })
}

// quantity: how many more, or fewer when it is below 0.
export function trackCart(key, quantity) {
    const [id, variantId] = key.split(':')
    const product = products.get(id)
    if (!product?.store?.id || !quantity) return
    const count = Math.abs(quantity)
    const variant = product.variants?.find((item) => item.id === variantId)
    const item = itemOf(product, { quantity: count, ...(variant && { item_variant: [variant.color, variant.size].filter(Boolean).join(' / ') }) })
    track(product.store.id, quantity > 0 ? 'add_to_cart' : 'remove_from_cart', { currency: currencyOf(product), value: round(product.price * count), items: [item] })
}

export const knowQuote = (quote) => know(quote.items)

// A step with the cart: view_cart, begin_checkout, add_shipping_info, add_payment_info. Each store
// hears of its own products only.
export function trackCartStep(event, quote, params) {
    knowQuote(quote)
    for (const store of quote.stores) {
        const items = quote.items.filter((item) => item.store.id === store.id && !item.issue).map((item) => itemOf(item, { quantity: item.quantity }))
        if (items.length) track(store.id, event, { currency: store.currency?.code, value: sum(items), ...params, items })
    }
}

// ---- Orders. The browser that ordered sends each one once.

const pendingOrders = () => { try { return JSON.parse(localStorage.getItem(PENDING)) || {} } catch { return {} } }
const savePending = (orders) => { try { localStorage.setItem(PENDING, JSON.stringify(orders)) } catch { /* not counted */ } }

// Called when the order is saved. It is sent from the page of the order, when it counts.
export function awaitPurchase(number) {
    const recent = Object.entries(pendingOrders()).filter(([, entry]) => Date.now() - entry.at < 30 * 24 * 60 * 60 * 1000)
    savePending({ ...Object.fromEntries(recent), [number]: { at: Date.now(), sent: false } })
}

const orderParams = (order) => ({
    transaction_id: order.number, currency: order.currency?.code,
    items: order.orderItems.map((item) => itemOf({ ...item.product, price: item.price }, { quantity: item.quantity })),
    // The number of the order stays out of the address.
    page_location: `${window.location.origin}/checkout/complete`,
})

// purchase is what the API says about it. An online payment counts once the API has checked it with
// the provider, cash on delivery once the order is placed, which needs a confirmed phone number.
export function trackPurchase(purchase) {
    const pending = pendingOrders()
    if (!pending[purchase.number] || pending[purchase.number].sent || purchase.payment?.due) return
    if (purchase.payment && purchase.payment.status !== 'PAID') return
    // Written down first, so a reload or a second tab does not send it again.
    savePending({ ...pending, [purchase.number]: { ...pending[purchase.number], sent: true } })
    for (const order of purchase.orders) {
        if (order.status !== 'CANCELLED') track(order.store.id, 'purchase', { ...orderParams(order), value: round(order.total - order.deliveryFee), shipping: order.deliveryFee })
    }
}

// The shopper cancelled the order of one store.
export function trackCancelled(purchaseNumber, order) {
    if (pendingOrders()[purchaseNumber]?.sent) track(order.store.id, 'refund', { ...orderParams(order), value: round(order.total - order.deliveryFee), shipping: order.deliveryFee })
}

// For the settings of a store: whether Google took the request. The event shows up in DebugView.
export function sendTestEvent(id) {
    return new Promise((resolve) => {
        const script = Object.assign(document.createElement('script'), { async: true, src: TAG + id })
        script.onload = () => {
            const timer = setTimeout(() => resolve(false), 5000)
            window.dataLayer = window.dataLayer || []
            gtag('js', new Date())
            gtag('config', id, { send_page_view: false, allow_google_signals: false, debug_mode: true })
            gtag('event', 'yetiwize_test', { send_to: id, debug_mode: true, event_callback: () => { clearTimeout(timer); resolve(true) } })
        }
        script.onerror = () => resolve(false)
        document.head.append(script)
    })
}
