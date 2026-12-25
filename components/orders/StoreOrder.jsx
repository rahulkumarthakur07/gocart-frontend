'use client'
import { useState } from "react"
import { MailIcon, PhoneIcon, TruckIcon } from "lucide-react"
import Avatar from "@/components/Avatar"
import StatusPill from "@/components/dashboard/StatusPill"
import Link from "@/components/Link"
import Timeline from "@/components/orders/Timeline"
import OrderReturns from "@/components/OrderReturns"
import ProductImage from "@/components/ProductImage"
import Rating from "@/components/Rating"
import RatingModal from "@/components/RatingModal"
import { estimateText } from "@/lib/delivery"
import { formatMoney } from "@/lib/money"
import { notify } from "@/lib/notify"
import { optionText } from "@/lib/options"
import { statusText } from "@/lib/order-status"

// What one store delivers. request(path, options) asks the API about this order, and onChange gets
// the whole purchase it answers with.
const StoreOrder = ({ order, request, onChange, onCancelled }) => {
    const { store, currency } = order
    const [rating, setRating] = useState(null)
    const [cancelling, setCancelling] = useState(false)

    const cancel = async () => {
        if (!confirm(`Cancel your order from ${store.name}?`)) return
        setCancelling(true)
        const saved = await notify(request('/cancel', { method: 'PATCH' }), 'Cancelling...', 'Order cancelled')
        setCancelling(false)
        if (!saved) return
        onCancelled?.()
        onChange(saved)
    }

    const items = order.orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
    const sums = [
        ['Subtotal', formatMoney(items, currency)],
        order.couponDiscount > 0 && ['Coupon', `-${formatMoney(order.couponDiscount, currency)}`],
        ['Delivery', order.deliveryFee > 0 ? formatMoney(order.deliveryFee, currency) : 'Free'],
    ].filter(Boolean)

    return (
        <section aria-label={store.name} className="rounded-xl border border-slate-200 bg-white">
            <header className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-slate-100 p-5">
                <Avatar src={store.logo} name={store.name} size={44} />
                <div className="min-w-0 flex-1 basis-48">
                    <Link href={`/b/${store.username}`} className="font-medium text-slate-800 hover:underline">{store.name}</Link>
                    <p className="text-xs text-slate-400">Order {order.number}</p>
                </div>
                <StatusPill value={order.status} label={statusText[order.status]} />
            </header>

            <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,1fr)_15rem]">
                <div>
                    <ul className="space-y-4">
                        {order.orderItems.map((item) => {
                            const given = order.ratings.find(({ productId }) => productId === item.product.id)
                            return (
                                <li key={item.id} className="flex items-center gap-3">
                                    <span className="flex size-16 shrink-0 items-center justify-center rounded-md bg-slate-100"><ProductImage src={item.image || item.product.images[0]} alt="" className="h-12 w-auto" width={48} height={48} /></span>
                                    <div className="min-w-0 flex-1">
                                        <Link href={`/product/${item.product.id}`} className="text-slate-700 hover:underline">{item.product.name}</Link>
                                        <p className="text-xs text-slate-400">{[optionText(item), `${item.quantity} × ${formatMoney(item.price, currency)}`].filter(Boolean).join(', ')}</p>
                                        {given ? <Rating value={given.rating} /> : order.status === 'DELIVERED' && <button type="button" onClick={() => setRating({ productId: item.product.id })} className="text-xs text-green-600 hover:underline">Rate product</button>}
                                    </div>
                                    <span className="shrink-0 text-slate-700">{formatMoney(item.price * item.quantity, currency)}</span>
                                </li>
                            )
                        })}
                    </ul>
                    <div className="mt-5 space-y-1 border-t border-slate-100 pt-4">
                        {sums.map(([label, value]) => <p key={label} className="flex justify-between"><span>{label}</span><span>{value}</span></p>)}
                        <p className="flex justify-between font-medium text-slate-800"><span>Store total</span><span>{formatMoney(order.total, currency)}</span></p>
                    </div>
                </div>

                <div className="space-y-5">
                    {!['DELIVERED', 'CANCELLED', 'AWAITING_PAYMENT'].includes(order.status) && <p className="flex gap-2 text-slate-600"><TruckIcon size={18} className="shrink-0 text-slate-400" /> <span>Estimated delivery<br /><b className="font-medium text-slate-800">{estimateText(order)}</b></span></p>}
                    {order.status === 'AWAITING_PAYMENT' ? <p>The store gets this order once it is paid.</p> : <Timeline order={order} />}
                    {(order.courier || order.trackingNumber || order.trackingUrl) && (
                        <div>
                            {(order.courier || order.trackingNumber) && <p className="break-words text-slate-700">{[order.courier, order.trackingNumber].filter(Boolean).join(': ')}</p>}
                            {order.trackingUrl && <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="text-green-600 hover:underline">Track the parcel</a>}
                        </div>
                    )}
                </div>
            </div>

            <footer className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 px-5 py-3 text-xs">
                {store.email && <a href={`mailto:${store.email}`} className="inline-flex items-center gap-1.5 hover:text-slate-800"><MailIcon size={14} /> {store.email}</a>}
                {store.contact && <a href={`tel:${store.contact}`} className="inline-flex items-center gap-1.5 hover:text-slate-800"><PhoneIcon size={14} /> {store.contact}</a>}
                <div className="ml-auto flex flex-wrap items-center gap-4">
                    <OrderReturns order={order} request={request} onChange={onChange} />
                    {['ORDER_PLACED', 'AWAITING_PAYMENT'].includes(order.status) && <button type="button" disabled={cancelling} onClick={cancel} className="text-sm text-red-500 hover:text-red-700 disabled:opacity-60">Cancel order</button>}
                </div>
            </footer>
            {rating && <RatingModal ratingModal={rating} setRatingModal={setRating} save={async (body) => onChange(await request('/ratings', { method: 'POST', body }))} />}
        </section>
    )
}

export default StoreOrder
