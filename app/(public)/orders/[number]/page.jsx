'use client'
import { useCallback, useEffect, useState } from "react"
import { ArrowLeftIcon, CheckIcon, DownloadIcon } from "lucide-react"
import { useParams, useSearchParams } from "next/navigation"
import { Message } from "@/components/Checkout"
import { MultiStoreNote } from "@/components/CartStore"
import Link from "@/components/Link"
import Loading from "@/components/Loading"
import PayPanel from "@/components/orders/PayPanel"
import StoreOrder from "@/components/orders/StoreOrder"
import { getToken } from "@/lib/auth-client"
import { api } from "@/lib/api"
import { trackCancelled, trackPurchase } from "@/lib/ga"
import { formatMoney } from "@/lib/money"
import { downloadInvoice, forgetOrder, keyOf, rememberOrder, trackOrder } from "@/lib/my-orders"
import { useNavigate } from "@/lib/navigation"
import { notify } from "@/lib/notify"
import { overallText } from "@/lib/order-status"
import { methodName } from "@/lib/payments"

const LOOK_EVERY = 30_000

// One purchase, right after it was placed and whenever the shopper comes back. The link in the
// email brings the key after the #. It is remembered here and taken out of the address, so a
// copied address or a screenshot does not give it away.
export default function OrderPage() {
    const { number } = useParams()
    const placed = useSearchParams().get('placed') === '1'
    const navigate = useNavigate()
    const [key, setKey] = useState(null)
    const [order, setOrder] = useState(null)
    const [failed, setFailed] = useState(null)

    useEffect(() => {
        let current = true
        const open = async () => {
            const linked = window.location.hash.slice(1)
            if (linked) window.history.replaceState(null, '', window.location.pathname + window.location.search)
            let found = linked || keyOf(number)
            // Somebody with an account does not need the key of this browser.
            if (!found && getToken()) found = (await api('/api/orders/purchases').catch(() => null))?.purchases.find((purchase) => purchase.number === number)?.key
            if (!current) return
            if (!found) return setFailed('unknown')
            setKey(found)
        }
        open()
        return () => { current = false }
    }, [number])

    const load = useCallback(async () => {
        try {
            const data = await trackOrder(number, key)()
            setOrder(data)
            setFailed(null)
            if (keyOf(number) !== key) rememberOrder({ ...data, key })
        } catch (error) {
            // A key that does not fit is worth nothing. Without a connection it stays.
            if (error.status === 404 && keyOf(number) === key) forgetOrder(number)
            setFailed(error.status === 404 ? 'unknown' : error.message)
        }
    }, [number, key])

    useEffect(() => { if (order) trackPurchase(order) }, [order])
    // Back from the provider, or the payment arrived while the page was open.
    const [waited, setWaited] = useState(false)
    useEffect(() => { if (order?.payment?.due) setWaited(true) }, [order?.payment?.due])

    // The stores move their orders while this page is open.
    useEffect(() => {
        if (!key) return
        load()
        const again = () => document.visibilityState === 'visible' && load()
        const timer = setInterval(again, LOOK_EVERY)
        document.addEventListener('visibilitychange', again)
        return () => {
            clearInterval(timer)
            document.removeEventListener('visibilitychange', again)
        }
    }, [key, load])

    if (!order && failed === 'unknown') return <Message title="We cannot open this order here" text="Use the link in your confirmation email, or let us send you the links to your orders." link={{ href: '/orders#find', label: 'Find my orders' }} />
    if (!order && failed) return <Message title="Could not load this order" text={failed} link={{ href: '/orders', label: 'My orders' }} />
    if (!order) return <Loading />

    const { customer, orders, currency, payment } = order
    const due = Boolean(payment?.due)
    const paidNow = payment?.status === 'PAID' && (waited || Date.now() - new Date(orders[0].createdAt) < 10 * 60_000)
    const { street, city, state, zip, country } = customer.address
    const subtotal = orders.reduce((sum, entry) => sum + entry.orderItems.reduce((all, item) => all + item.price * item.quantity, 0), 0)
    const coupons = orders.reduce((sum, entry) => sum + entry.couponDiscount, 0)
    const offers = order.discount - coupons
    // The total stays what was ordered. A cancelled part is not paid.
    const cancelled = orders.reduce((sum, entry) => sum + (entry.status === 'CANCELLED' ? entry.total : 0), 0)
    const request = (id) => (path, options) => trackOrder(number, key)(`/orders/${id}${path}`, options)

    return (
        <div className="mx-6 text-sm text-slate-500">
            <div className="mx-auto mb-24 max-w-5xl">
                {(placed && !payment) || (paidNow && !due) ? (
                    <div className="mt-8 flex flex-wrap items-center gap-4 rounded-xl bg-green-50 p-5 text-green-800 sm:p-6">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-green-600 text-white"><CheckIcon size={24} /></span>
                        <div className="min-w-0 flex-1 basis-60">
                            <h1 className="text-xl font-semibold">{payment ? 'Thank you, your order is paid' : 'Thank you, your order is placed'}</h1>
                            <p>We are sending the details and your invoice to <b className="break-words font-medium">{customer.email}</b>. This browser remembers the order, so you can come back to it under My orders.</p>
                        </div>
                    </div>
                ) : <Link href="/orders" className="mt-8 inline-flex items-center gap-1.5 hover:text-slate-800"><ArrowLeftIcon size={16} /> My orders</Link>}

                {due && <PayPanel order={order} request={trackOrder(number, key)} onChange={setOrder} />}
                {payment && !due && payment.status !== 'PAID' && orders.every(({ status }) => status === 'CANCELLED') && <p className="mt-8 rounded-xl bg-slate-50 p-5">This order was not paid in time, so it was cancelled. Nothing was charged. If money did leave your account, contact us with the order number and we send it back.</p>}

                <div className="mb-6 mt-6 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-semibold text-slate-800">Order {order.number}</h2>
                        <p className="mt-1">{new Date(order.createdAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })}. <span className="font-medium text-slate-700">{overallText(orders)}</span></p>
                    </div>
                    {!due && <button type="button" onClick={() => notify(downloadInvoice(number, key), 'Getting your invoice...', 'Invoice downloaded')} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-slate-700 hover:bg-slate-50"><DownloadIcon size={16} /> Invoice</button>}
                </div>
                {failed && <p role="status" className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-amber-700">Could not get the latest news. This is what we knew last.</p>}
                <MultiStoreNote count={orders.length} className="mb-6 bg-green-50 text-green-800" />

                <div className="space-y-6">
                    {orders.map((entry) => <StoreOrder key={entry.id} order={entry} request={request(entry.id)} onChange={setOrder} onCancelled={() => trackCancelled(number, entry)} />)}
                </div>

                <div className="mt-6 grid gap-6 md:grid-cols-2">
                    <section className="rounded-xl border border-slate-200 p-5">
                        <h3 className="font-medium text-slate-800">Delivery</h3>
                        <address className="mt-3 not-italic text-slate-600">
                            <p>{customer.name}</p>
                            <p>{street}</p>
                            <p>{city}, {state} {zip}</p>
                            <p>{country}</p>
                            <p className="mt-2">{customer.phone}</p>
                            <p className="break-words">{customer.email}</p>
                        </address>
                    </section>
                    <section className="rounded-xl border border-slate-200 p-5">
                        <h3 className="font-medium text-slate-800">Total</h3>
                        <div className="mt-3 space-y-1">
                            {currency ? (
                                <>
                                    <p className="flex justify-between"><span>Subtotal</span><span>{formatMoney(subtotal, currency)}</span></p>
                                    {coupons > 0 && <p className="flex justify-between"><span>Coupon</span><span>-{formatMoney(coupons, currency)}</span></p>}
                                    <p className="flex justify-between"><span>Total delivery</span><span>{order.deliveryFee > 0 ? formatMoney(order.deliveryFee, currency) : 'Free'}</span></p>
                                    <p className="flex justify-between pt-1 text-base font-medium text-slate-800"><span>Grand total</span><span>{formatMoney(order.total, currency)}</span></p>
                                    {cancelled > 0 && (
                                        <>
                                            <p className="flex justify-between"><span>Cancelled</span><span>-{formatMoney(cancelled, currency)}</span></p>
                                            <p className="flex justify-between font-medium text-slate-800"><span>New total</span><span>{formatMoney(order.total - cancelled, currency)}</span></p>
                                        </>
                                    )}
                                    {offers > 0.0001 && <p className="text-green-600">You saved {formatMoney(offers, currency)} with offers.</p>}
                                </>
                            ) : (
                                <>
                                    {orders.map((entry) => <p key={entry.id} className="flex justify-between"><span>{entry.store.name}{entry.status === 'CANCELLED' && ' (cancelled)'}</span><span>{formatMoney(entry.total, entry.currency)}</span></p>)}
                                    <p className="pt-1 text-xs text-slate-400">These stores use different currencies, so each one has its own total.</p>
                                </>
                            )}
                            <p className="pt-2">{methodName(payment?.method ?? 'COD')}{payment?.sandbox ? ' (test mode)' : ''}{due ? ', not paid yet' : orders.every(({ isPaid }) => isPaid) ? ', paid' : ''}</p>
                        </div>
                    </section>
                </div>

                {(placed || paidNow) && !due && <button type="button" onClick={() => navigate('/shop')} className="mt-8 rounded-lg bg-slate-800 px-6 py-2.5 text-white hover:bg-slate-900">Continue shopping</button>}
            </div>
        </div>
    )
}
