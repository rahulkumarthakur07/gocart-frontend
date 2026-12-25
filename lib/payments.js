// The ways to pay, as the API names them.
export const methodNames = { COD: 'Cash on delivery', ESEWA: 'eSewa', KHALTI: 'Khalti', FONEPAY: 'Fonepay QR', STRIPE: 'Stripe' }
// What the shopper reads at the checkout.
export const methodTexts = { ESEWA: 'Pay from your eSewa wallet.', KHALTI: 'Pay with your Khalti wallet, or with the banks and cards that Khalti offers.', FONEPAY: 'Scan a QR code with your mobile banking app.' }
export const methodName = (method) => methodNames[method] || method
export const onlineOptions = ['ESEWA', 'KHALTI', 'FONEPAY'].map((value) => ({ value, label: methodNames[value] }))

export const paymentTones = { PENDING: 'pending', PAID: 'paid', FAILED: 'out_of_stock', EXPIRED: 'off' }
export const paymentStates = { PENDING: 'Waiting', PAID: 'Paid', FAILED: 'Failed', EXPIRED: 'Expired' }

// Payments are always in NPR, whatever the shop's own currency is written like.
export const rupees = (amount) => `Rs. ${Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

// Goes to the provider with what the API answered. True when the browser leaves this page.
export function followPayment({ action }) {
    if (action.type === 'redirect') {
        window.location.assign(action.url)
        return true
    }
    if (action.type !== 'form') return false
    const form = Object.assign(document.createElement('form'), { method: 'POST', action: action.url, hidden: true })
    for (const [name, value] of Object.entries(action.fields)) form.append(Object.assign(document.createElement('input'), { type: 'hidden', name, value }))
    document.body.append(form)
    form.submit()
    return true
}

// The QR code of an order that was just placed, for its page. Kept in this tab only.
const QR = 'yetiwize_qr'
export const keepQr = (number, text) => { try { sessionStorage.setItem(QR, JSON.stringify({ number, text })) } catch { /* the page makes a new one */ } }
export function takeQr(number) {
    try {
        const kept = JSON.parse(sessionStorage.getItem(QR))
        return kept?.number === number ? kept.text : null
    } catch {
        return null
    }
}
