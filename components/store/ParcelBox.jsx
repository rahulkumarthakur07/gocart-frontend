'use client'
import { useState } from "react"
import { RefreshCwIcon } from "lucide-react"
import { drawerField } from "@/components/dashboard/Drawer"
import StatusPill from "@/components/dashboard/StatusPill"
import { api } from "@/lib/api"
import { useLoaded } from "@/lib/loaded"
import { notify } from "@/lib/notify"
import { canCancel } from "@/lib/order-status"
import { can } from "@/lib/permissions"

export const parcelNames = { BOOKED: 'Booked', PICKED_UP: 'Picked up', IN_TRANSIT: 'In transit', OUT_FOR_DELIVERY: 'Out for delivery', DELIVERED: 'Delivered', RETURNING: 'Coming back', CANCELLED: 'Cancelled' }
const tones = { DELIVERED: 'on', RETURNING: 'out_of_stock', CANCELLED: 'off', BOOKED: 'pending' }
const typeNames = { Door2Door: 'Collected here, brought to the door', Branch2Door: 'You bring it to the branch, brought to the door', Door2Branch: 'Collected here, picked up at the branch', Branch2Branch: 'From branch to branch' }
const when = (date) => new Date(date).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

// Books the parcel of an order with a connected courier, and shows where it is. Nothing without
// such a courier: the store then types in the tracking number. onChange gets the changed order.
const ParcelBox = ({ order, onChange, disabled }) => {
    const parcel = order.shipments?.find(({ status }) => status !== 'CANCELLED')
    const mayBook = can('orders.write', 'shipping.write') && canCancel(order.status) && !parcel
    const { data } = useLoaded(mayBook && '/api/vendor/couriers')
    const couriers = data?.couriers.filter(({ books }) => books) ?? []
    const [key, setKey] = useState('')
    const courier = couriers.find((item) => item.key === key)
    const { data: list, failed } = useLoaded(courier && `/api/vendor/couriers/${key}/places`)
    const [form, setForm] = useState({ branch: '', type: '', weight: '1', note: '' })
    const [saving, setSaving] = useState(false)
    const set = (name) => (e) => setForm({ ...form, [name]: e.target.value })

    const run = async (options, path, loading, done) => {
        setSaving(true)
        const saved = await notify(api(`/api/vendor/orders/${order.id}/shipment${path}`, options), loading, done)
        setSaving(false)
        if (saved) onChange(saved)
    }
    const book = () => run({ method: 'POST', body: { ...form, provider: key, type: form.type || courier.types[0] } }, '', `Booking with ${courier.name}...`, 'Parcel booked')
    const undo = () => {
        if (!confirm(`Take the booking off this order? ${parcel.courier} cannot cancel it from here, so cancel it in their portal too.`)) return
        run({ method: 'DELETE' }, '', 'Removing the booking...', 'Booking removed. Cancel it in the portal of the courier too.')
    }

    if (parcel?.externalId) return (
        <section className="mt-6 border-t border-slate-100 pt-5">
            <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-medium text-slate-800">Parcel with {parcel.courier}</h3>
                <StatusPill value={parcelNames[parcel.status]} tone={tones[parcel.status] || 'shipped'} />
            </div>
            <p className="mt-1">Tracking number <b className="font-medium text-slate-800">{parcel.trackingNumber}</b></p>
            <ul className="mt-3 space-y-1 text-xs">{parcel.events.map((event, index) => <li key={index}>{when(event.createdAt)}: {event.note || parcelNames[event.status]}</li>)}</ul>
            <div className="mt-3 flex flex-wrap gap-2">
                {parcel.status !== 'DELIVERED' && <button type="button" disabled={saving || disabled} onClick={() => run({ method: 'POST' }, '/refresh', `Asking ${parcel.courier}...`, 'This is the latest news')} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-60"><RefreshCwIcon size={14} /> Refresh</button>}
                {canCancel(order.status) && <button type="button" disabled={saving || disabled} onClick={undo} className="rounded-lg px-3 py-1.5 text-red-600 hover:bg-red-50 disabled:opacity-60">Remove booking</button>}
            </div>
            <p className="mt-2 text-xs">The order moves on by itself with the news of the courier. Print the label in their portal.</p>
        </section>
    )
    if (!couriers.length) return null

    return (
        <section className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="font-medium text-slate-800">Book a courier</h3>
            <p className="mt-0.5 text-xs">Or ship it yourself with Mark shipped, and enter the tracking number.</p>
            <label className="mt-3 block">Courier
                <select value={key} onChange={(e) => setKey(e.target.value)} disabled={saving || disabled} className={drawerField}>
                    <option value="">Choose a courier</option>
                    {couriers.map((item) => <option key={item.key} value={item.key}>{item.name}{item.sandbox ? ' (test mode)' : ''}</option>)}
                </select>
            </label>
            {courier && (failed ? <p role="alert" className="mt-3 text-red-600">{failed}</p> : !list ? <p className="mt-3">Loading the branches...</p> : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="block sm:col-span-2">Branch for {order.address.city}
                        <select value={form.branch} onChange={set('branch')} disabled={saving} className={drawerField}>
                            <option value="">Choose the branch near the customer</option>
                            {list.places.map((place) => <option key={place.name} value={place.name}>{place.name}{place.district && `, ${place.district}`}</option>)}
                        </select>
                    </label>
                    {courier.types?.length > 0 && (
                        <label className="block sm:col-span-2">Delivery
                            <select value={form.type || courier.types[0]} onChange={set('type')} disabled={saving} className={drawerField}>{courier.types.map((type) => <option key={type} value={type}>{typeNames[type] || type}</option>)}</select>
                        </label>
                    )}
                    <label className="block">Weight in kg<input type="number" min="0.1" max="100" step="0.1" value={form.weight} onChange={set('weight')} disabled={saving} className={drawerField} /></label>
                    <label className="block">Note for the courier<input value={form.note} onChange={set('note')} maxLength={200} disabled={saving} className={drawerField} /></label>
                    <p className="text-xs sm:col-span-2">{order.paymentMethod === 'COD' && !order.isPaid ? 'The courier collects the total of the order from the customer.' : 'The order is paid, so the courier collects nothing.'}</p>
                    <button type="button" disabled={saving || disabled || !form.branch} onClick={book} className="justify-self-start rounded-lg bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-60">Book parcel</button>
                </div>
            ))}
        </section>
    )
}

export default ParcelBox
