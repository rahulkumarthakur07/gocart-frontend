'use client'
import { useState } from "react"
import Link from "@/components/Link"
import Loading from "@/components/Loading"
import ProviderCard, { ProviderSection } from "@/components/providers/ProviderCard"
import ProviderDrawer from "@/components/providers/ProviderDrawer"
import { api } from "@/lib/api"
import { getStoredUser } from "@/lib/auth-client"
import { useLoaded } from "@/lib/loaded"
import { providerActions } from "@/lib/provider-actions"

const BASE = '/api/vendor/providers/shipping'

const noteOf = (item) => {
    if (item.byHand) return item.enabled ? 'You can choose it when you ship an order.' : 'Turn it on to choose it when you ship an order.'
    if (item.enabled && item.status === 'CONNECTED') return 'Parcels are booked with your own account.'
    return item.byPlatform ? `You can book with it through the account of Yetiwize.${item.mayConnect ? ' Or connect your own.' : ''}` : 'Connect your account to book parcels from an order.'
}

export default function StoreDelivery() {
    const { data, failed } = useLoaded(BASE)
    const { toggle, remove } = providerActions(BASE)
    const [open, setOpen] = useState(null)
    const store = getStoredUser()?.store

    if (!data) return failed ? <p className="py-20 text-center text-slate-400">{failed}</p> : <Loading />
    const selected = data.providers.find(({ key }) => key === open)
    const full = (item) => item.fields.every(({ filled }) => filled)

    return (
        <div className="text-sm text-slate-500">
            <ProviderSection title="Couriers" text="Connect a courier to book parcels and follow them from your orders. Connecting is free. The courier charges you for the deliveries.">
                {data.providers.map((item) => (
                    <ProviderCard key={item.key} provider={item} note={noteOf(item)}
                        {...(item.mayConnect && {
                            onToggle: full(item) ? () => toggle(item) : undefined,
                            onConfigure: () => setOpen(item.key),
                            configureLabel: item.byHand ? 'Details' : item.fields.some(({ filled }) => filled) ? 'Configure' : 'Connect your account',
                            onTest: !item.byHand && full(item) ? () => api(`${BASE}/${item.key}/test`, { method: 'POST' }) : undefined,
                        })}
                    />
                ))}
            </ProviderSection>
            {!data.providers.length && <p className="-mt-6 mb-10 rounded-xl border border-slate-200 bg-white p-6 text-center">No courier is open for your store yet. Ask us under Help &amp; Support.</p>}

            <div className="grid gap-4 md:grid-cols-2">
                <section className="rounded-xl border border-slate-200 bg-white p-5">
                    <h2 className="text-base font-medium text-slate-800">Pickup address</h2>
                    <p className="mt-2 break-words text-slate-800">{store?.address || 'No address yet'}</p>
                    <p>{store?.contact}</p>
                    <p className="mt-2">Couriers collect from your address. Nepal Can Move collects through the branch you choose in its settings.</p>
                    <Link href="/store/settings" className="mt-3 inline-block font-medium text-green-700 hover:underline">Change it in Store details</Link>
                </section>
                <section className="rounded-xl border border-slate-200 bg-white p-5">
                    <h2 className="text-base font-medium text-slate-800">Delivery charge and time</h2>
                    <p className="mt-2">What customers pay for delivery and how long it takes is the same for every courier.</p>
                    <Link href="/store/settings#delivery" className="mt-3 inline-block font-medium text-green-700 hover:underline">Change charge and time</Link>
                </section>
                <section className="rounded-xl border border-slate-200 bg-white p-5 md:col-span-2">
                    <h2 className="text-base font-medium text-slate-800">Without a connected courier</h2>
                    <p className="mt-2">Open an order, choose Mark shipped and enter the courier and the tracking number. The customer sees them with the order. You move the order on yourself until it is delivered.</p>
                    <Link href="/store/shipping" className="mt-3 inline-block font-medium text-green-700 hover:underline">Go to the orders to ship</Link>
                </section>
            </div>

            {selected && <ProviderDrawer store provider={selected} path={`${BASE}/${selected.key}`} onClose={() => setOpen(null)} onRemove={!selected.byHand && selected.fields.some(({ filled }) => filled) ? async () => { if (await remove(selected)) setOpen(null) } : undefined} />}
        </div>
    )
}
