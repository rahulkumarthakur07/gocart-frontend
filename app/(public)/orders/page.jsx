'use client'
import { useEffect, useState } from "react"
import { ChevronRightIcon, PackageIcon } from "lucide-react"
import toast from "react-hot-toast"
import { useDispatch } from "react-redux"
import AccountNav from "@/components/AccountNav"
import Avatar from "@/components/Avatar"
import StatusPill from "@/components/dashboard/StatusPill"
import Link from "@/components/Link"
import Loading from "@/components/Loading"
import OrderItem from "@/components/OrderItem"
import { api } from "@/lib/api"
import { getToken } from "@/lib/auth-client"
import { productsChanged } from "@/lib/features/product/productSlice"
import { formatMoney } from "@/lib/money"
import { forgetOrder, loadOrders, savedOrders } from "@/lib/my-orders"
import { overallText, statusText } from "@/lib/order-status"

const OrderCard = ({ order }) => (
    <Link href={`/orders/${order.number}`} className="block rounded-xl border border-slate-200 p-5 transition hover:border-slate-300 hover:bg-slate-50/60">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
            <div>
                <h2 className="font-medium text-slate-800">{order.number}</h2>
                <p className="text-xs text-slate-400">{new Date(order.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}</p>
            </div>
            <div className="flex items-center gap-3 text-right">
                <div>
                    {order.currency && <p className="font-medium text-slate-800">{formatMoney(order.total, order.currency)}</p>}
                    <p className="text-xs">{overallText(order.orders)}</p>
                </div>
                <ChevronRightIcon size={18} className="text-slate-400" />
            </div>
        </div>
        <ul className="mt-4 space-y-3 border-t border-slate-100 pt-4">
            {order.orders.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-center gap-3">
                    <Avatar src={entry.store.logo} name={entry.store.name} size={32} />
                    <div className="min-w-0 flex-1 basis-40">
                        <p className="truncate text-slate-700">{entry.store.name}</p>
                        <p className="truncate text-xs text-slate-400">{entry.orderItems.map((item) => `${item.quantity} × ${item.product.name}`).join(', ')}</p>
                    </div>
                    <StatusPill value={entry.status} label={statusText[entry.status]} />
                </li>
            ))}
        </ul>
    </Link>
)

// Sends the links of all orders with an email address to that address.
const FindOrders = () => {
    const [email, setEmail] = useState('')
    const [state, setState] = useState({})

    const onSubmit = async (event) => {
        event.preventDefault()
        setState({ busy: true })
        try {
            await api('/api/track/links', { method: 'POST', body: { email } })
            setState({ sent: true })
        } catch (error) {
            setState({ error: error.message })
        }
    }

    return (
        <section id="find" className="mt-10 rounded-xl bg-slate-50 p-5 sm:p-6">
            <h2 className="font-medium text-slate-800">Missing an order?</h2>
            <p className="mt-1">If you ordered in another browser, we can send the links to your orders to your email address.</p>
            {state.sent ? <p role="status" className="mt-4 text-green-700">If there are orders for this address, an email with the links is on its way.</p> : (
                <form onSubmit={onSubmit} className="mt-4 flex max-w-lg gap-3 max-sm:flex-col">
                    <input type="email" aria-label="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none focus:border-green-500" required />
                    <button disabled={state.busy} className="rounded-lg bg-slate-800 px-5 py-2.5 text-white hover:bg-slate-900 disabled:opacity-60">Send me the links</button>
                </form>
            )}
            {state.error && <p role="alert" className="mt-2 text-red-500">{state.error}</p>}
        </section>
    )
}

// The orders of this browser, and those of the account if somebody is signed in.
export default function Orders() {
    const dispatch = useDispatch()
    const [orders, setOrders] = useState(null)
    // From before a purchase could have more than one store in it. Only accounts have those.
    const [earlier, setEarlier] = useState([])
    const [signedIn, setSignedIn] = useState(false)
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        const load = async () => {
            const saved = savedOrders()
            const [own, account] = await Promise.all([loadOrders(saved), getToken() ? api('/api/orders/purchases').catch((error) => { if (error.status !== 401) throw error }) : null])
            for (const { number } of saved) if (!own.some((order) => order.number === number)) forgetOrder(number)
            const all = new Map([...own, ...(account?.purchases ?? [])].map((order) => [order.number, order]))
            setOrders([...all.values()].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)))
            setEarlier(account?.earlier ?? [])
            setSignedIn(Boolean(account))
        }
        load().catch(() => setFailed(true))
    }, [])

    const replace = (updated) => setEarlier((current) => current.map((item) => item.id === updated.id ? updated : item))
    const cancelOrder = async (order) => {
        if (!confirm('Cancel this order?')) return
        try {
            replace(await api(`/api/orders/${order.id}/cancel`, { method: 'PATCH' }))
            dispatch(productsChanged())
            toast.success('Order cancelled')
        } catch (error) {
            toast.error(error.message)
        }
    }

    if (!orders && !failed) return <Loading />

    return (
        <div className="mx-6 min-h-[70vh] text-sm text-slate-500">
            <div className="mx-auto mb-20 mt-10 max-w-5xl">
                {signedIn && <AccountNav />}
                <h1 className="my-6 text-2xl font-semibold text-slate-800">My orders</h1>
                {failed ? <p className="py-16 text-center">Could not load your orders. Check your internet connection and reload the page.</p>
                    : orders.length + earlier.length === 0 ? (
                        <div className="flex flex-col items-center py-16 text-center">
                            <PackageIcon size={40} strokeWidth={1.5} className="text-slate-300" />
                            <p className="mt-4 text-lg text-slate-600">{signedIn ? 'No orders yet' : 'No orders in this browser yet'}</p>
                            <p className="mt-1">They show up here when you order.{!signedIn && ' You do not need an account.'}</p>
                            <Link href="/shop" className="mt-6 rounded-lg bg-slate-800 px-6 py-2.5 text-white hover:bg-slate-900">Start shopping</Link>
                        </div>
                    ) : <div className="space-y-4">{orders.map((order) => <OrderCard key={order.number} order={order} />)}</div>}

                {earlier.length > 0 && (
                    <>
                        {orders.length > 0 && <h2 className="mt-10 text-lg font-medium text-slate-800">Earlier orders</h2>}
                        <table className="w-full table-auto border-separate border-spacing-x-4 border-spacing-y-12 text-slate-500">
                            <thead>
                                <tr className="text-slate-600 max-md:hidden">
                                    <th className="text-left">Product</th>
                                    <th className="text-center">Total Price</th>
                                    <th className="text-left">Address</th>
                                    <th className="text-left">Status</th>
                                </tr>
                            </thead>
                            <tbody>{earlier.map((order) => <OrderItem order={order} key={order.id} onCancel={cancelOrder} onChange={replace} />)}</tbody>
                        </table>
                    </>
                )}
                {!failed && <FindOrders />}
            </div>
        </div>
    )
}
