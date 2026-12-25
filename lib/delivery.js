import { formatMoney } from "./money"

// store is one from the API, with its currency.
export function deliveryText({ deliveryFee, freeDeliveryFrom, deliveryEstimate, currency }) {
    const fee = !deliveryFee ? 'Free delivery' : `Delivery ${formatMoney(deliveryFee, currency)}${freeDeliveryFrom ? `, free from ${formatMoney(freeDeliveryFrom, currency)}` : ''}`
    return deliveryEstimate ? `${fee} (${deliveryEstimate})` : fee
}

// What a store can choose from in its settings, besides a text of its own.
export const deliveryEstimates = ['Same-day delivery', '1–2 business days', '2–4 business days', '5–7 business days']

// For a cart or an order. A store that has not said how long it takes is still listed.
export const estimateText = ({ deliveryEstimate }) => deliveryEstimate || 'The store will confirm the time'
