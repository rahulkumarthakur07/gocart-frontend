// The steps of an order, as in backend/src/lib/lists.js. It only moves forward, and may skip some.
export const FLOW = ['ORDER_PLACED', 'CONFIRMED', 'PROCESSING', 'READY_FOR_DISPATCH', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED']
const at = (status) => FLOW.indexOf(status)

// What a shopper reads.
export const statusText = {
    AWAITING_PAYMENT: 'Waiting for payment',
    ORDER_PLACED: 'Order placed',
    CONFIRMED: 'Order confirmed',
    PROCESSING: 'Processing',
    READY_FOR_DISPATCH: 'Ready for dispatch',
    SHIPPED: 'Shipped',
    OUT_FOR_DELIVERY: 'Out for delivery',
    DELIVERED: 'Delivered',
    CANCELLED: 'Cancelled',
}
// In lists and filters of the dashboards.
export const shortStatus = { ...statusText, AWAITING_PAYMENT: 'Not paid yet', ORDER_PLACED: 'Placed', CONFIRMED: 'Confirmed', READY_FOR_DISPATCH: 'Ready' }

export const beforeShipping = FLOW.slice(0, at('SHIPPED'))
export const onTheWay = ['SHIPPED', 'OUT_FOR_DELIVERY']
// A store can cancel until the parcel is on its way. From then on there is tracking.
export const canCancel = (status) => beforeShipping.includes(status)
export const hasTracking = (status) => at(status) >= at('SHIPPED')
export const laterThan = (status) => at(status) < 0 ? [] : FLOW.slice(at(status) + 1)

// What the main button in the dashboard does next.
export const nextStep = {
    ORDER_PLACED: { status: 'CONFIRMED', label: 'Confirm order', hint: 'Next: tell the customer that you have the order.' },
    CONFIRMED: { status: 'PROCESSING', label: 'Start packing', hint: 'Next: get the parcel ready.' },
    PROCESSING: { status: 'READY_FOR_DISPATCH', label: 'Ready for dispatch', hint: 'Next: say when the parcel is packed.' },
    READY_FOR_DISPATCH: { status: 'SHIPPED', label: 'Mark shipped', hint: 'Next: hand it to a courier.' },
    SHIPPED: { status: 'OUT_FOR_DELIVERY', label: 'Out for delivery', hint: 'Next: say when it is on the last stretch.' },
    OUT_FOR_DELIVERY: { status: 'DELIVERED', label: 'Mark delivered', hint: 'Next: mark it delivered when it arrives.' },
}

// One line about all stores of a purchase together.
export function overallText(orders) {
    const open = orders.filter(({ status }) => status !== 'CANCELLED')
    if (!open.length) return 'Cancelled'
    if (open.some(({ status }) => status === 'AWAITING_PAYMENT')) return 'Waiting for payment'
    const delivered = open.filter(({ status }) => status === 'DELIVERED').length
    if (delivered === open.length) return 'Delivered'
    if (delivered) return `${delivered} of ${open.length} deliveries arrived`
    if (open.length === 1) return statusText[open[0].status]
    const moving = open.filter(({ status }) => onTheWay.includes(status)).length
    if (moving) return `${moving} of ${open.length} deliveries on the way`
    return open.every(({ status }) => status === 'ORDER_PLACED') ? 'Order placed' : 'Being prepared'
}
