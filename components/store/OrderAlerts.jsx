'use client'
import { useEffect, useRef, useState } from "react"
import { ShoppingBagIcon, XIcon } from "lucide-react"
import { announceChange } from "@/lib/api"
import { formatMoney } from "@/lib/money"
import { useNavigate } from "@/lib/navigation"
import { listenForOrders } from "@/lib/order-events"

const STAY = 8_000
const LEAVE = 300
const MOST = 4

// One new order. It goes by itself, but not while somebody points at it or looks elsewhere.
const Alert = ({ order, onOpen, onGone }) => {
    const [held, setHeld] = useState(false)
    const [leaving, setLeaving] = useState(false)
    const gone = useRef(onGone)
    gone.current = onGone

    useEffect(() => {
        if (leaving) {
            const timer = setTimeout(() => gone.current(), LEAVE)
            return () => clearTimeout(timer)
        }
        if (held) return
        let timer
        const start = () => {
            clearTimeout(timer)
            if (document.visibilityState === 'visible') timer = setTimeout(() => setLeaving(true), STAY)
        }
        start()
        document.addEventListener('visibilitychange', start)
        return () => {
            clearTimeout(timer)
            document.removeEventListener('visibilitychange', start)
        }
    }, [held, leaving])

    const { number, customer, items, total, currency } = order
    return (
        <li
            onMouseEnter={() => setHeld(true)}
            onMouseLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
            className={`order-alert pointer-events-auto relative rounded-[20px] border border-white/60 bg-white/85 shadow-[0_12px_32px_rgb(6_20_12_/_0.18)] backdrop-blur-xl ${leaving ? 'order-alert-out' : ''}`}
        >
            <button type="button" onClick={() => { setLeaving(true); onOpen() }} className="flex w-full items-start gap-3 rounded-[20px] p-3.5 pr-10 text-left">
                <span className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-green-700 text-white"><ShoppingBagIcon size={20} /></span>
                <span className="min-w-0 flex-1 text-sm leading-snug text-slate-600">
                    <b className="block font-semibold text-slate-800">New order from {customer}</b>
                    <span className="block">{items} {items === 1 ? 'item' : 'items'}, {formatMoney(total, currency)}</span>
                    <span className="block truncate text-xs text-slate-500">{number}. <span className="font-medium text-green-700">Open order</span></span>
                </span>
            </button>
            <button type="button" onClick={() => setLeaving(true)} aria-label="Dismiss" className="absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full text-slate-500 hover:bg-slate-100"><XIcon size={14} /></button>
        </li>
    )
}

// New orders, shown on every page of the store's dashboard. The orders themselves are in the list
// whether or not this was open.
const OrderAlerts = () => {
    const navigate = useNavigate()
    const [alerts, setAlerts] = useState([])

    useEffect(() => listenForOrders((order) => {
        setAlerts((current) => [order, ...current])
        // The lists and counts on the screen load again.
        announceChange()
    }), [])

    const remove = (id) => setAlerts((current) => current.filter((order) => order.id !== id))
    const more = alerts.length - MOST

    return (
        <ol aria-live="polite" aria-label="New orders" className="pointer-events-none fixed right-3 top-3 z-50 flex w-[min(22rem,calc(100vw-1.5rem))] flex-col gap-2.5 sm:right-5 sm:top-5">
            {alerts.slice(0, MOST).map((order) => <Alert key={order.id} order={order} onOpen={() => navigate(`/store/orders?open=${order.id}`)} onGone={() => remove(order.id)} />)}
            {more > 0 && (
                <li className="order-alert pointer-events-auto self-end rounded-full bg-white/90 text-sm shadow-lg backdrop-blur-xl">
                    <button type="button" onClick={() => { setAlerts([]); navigate('/store/orders?status=ORDER_PLACED') }} className="px-4 py-2 font-medium text-green-700">{more} more new {more === 1 ? 'order' : 'orders'}</button>
                </li>
            )}
        </ol>
    )
}

export default OrderAlerts
