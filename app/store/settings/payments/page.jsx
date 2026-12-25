'use client'
import { useState } from "react"
import Loading from "@/components/Loading"
import StatusPill from "@/components/dashboard/StatusPill"
import TableCard from "@/components/dashboard/TableCard"
import PaymentDrawer from "@/components/providers/PaymentDrawer"
import ProviderCard, { ProviderSection } from "@/components/providers/ProviderCard"
import ProviderDrawer from "@/components/providers/ProviderDrawer"
import { api } from "@/lib/api"
import { useList } from "@/lib/list"
import { useLoaded } from "@/lib/loaded"
import { providerActions } from "@/lib/provider-actions"
import { onlineOptions, paymentStates, paymentTones, rupees } from "@/lib/payments"

const BASE = '/api/vendor/providers/payments'
const day = (date) => new Date(date).toLocaleDateString(undefined, { dateStyle: 'medium' })
const method = { name: 'method', label: 'Any method', options: onlineOptions }

const noteOf = (item) => {
    if (item.enabled && item.status === 'CONNECTED') return 'Payments go to your own account.'
    if (item.byPlatform) return `On at your checkout through the account of Yetiwize.${item.mayConnect ? ' Connect your own to get the money directly.' : ''}`
    return 'Connect your account to offer it at your checkout.'
}

const Settled = ({ share }) => {
    if (share.refundDue) return <StatusPill value="To refund" tone="pending" />
    if (share.direct) return 'In your account'
    if (share.settledAt) return <>Paid out {day(share.settledAt)}<p className="text-xs">{share.settledNote}</p></>
    return <StatusPill value="Not paid out yet" tone="pending" />
}

export default function StorePayments() {
    const { data, failed } = useLoaded(BASE)
    const { toggle, remove } = providerActions(BASE)
    const [open, setOpen] = useState(null)
    const [payment, setPayment] = useState(null)
    const shares = useList('/api/vendor/payments', { sort: 'created', dir: 'desc' }, { inAddress: false })
    const own = useList('/api/vendor/payments/own', { sort: 'created', dir: 'desc' }, { inAddress: false })

    if (!data) return failed ? <p className="py-20 text-center text-slate-400">{failed}</p> : <Loading />
    const selected = data.providers.find(({ key }) => key === open)

    return (
        <div className="text-sm text-slate-500">
            <ProviderSection title="Payments" text="How customers can pay you online. Cash on delivery is always on. If a cart has products of other stores too, the payment goes to Yetiwize and we pay you your part.">
                {data.providers.map((item) => (
                    <ProviderCard key={item.key} provider={item} note={noteOf(item)}
                        {...(item.mayConnect && {
                            onToggle: item.fields.every(({ filled }) => filled) ? () => toggle(item) : undefined,
                            onConfigure: () => setOpen(item.key),
                            configureLabel: item.fields.some(({ filled }) => filled) ? 'Configure' : 'Connect your account',
                            onTest: item.fields.every(({ filled }) => filled) ? () => api(`${BASE}/${item.key}/test`, { method: 'POST' }) : undefined,
                        })}
                    />
                ))}
            </ProviderSection>
            {!data.providers.length && <p className="-mt-6 mb-10 rounded-xl border border-slate-200 bg-white p-6 text-center">No payment gateway is open for your store yet. Ask us under Help &amp; Support.</p>}

            <TableCard
                title="Online payments"
                list={shares}
                noun="payments"
                filters={[method]}
                columns={[
                    { label: 'Order' }, { label: 'Method' }, { label: 'Paid', className: 'hidden md:table-cell', sort: 'created', desc: true },
                    { label: 'Amount', sort: 'amount', desc: true }, { label: 'Platform fee', className: 'hidden lg:table-cell' }, { label: 'For you', className: 'hidden sm:table-cell' }, { label: 'Paid out' },
                ]}
                empty="No online payments yet"
                renderRow={(share) => (
                    <tr key={share.id} className="border-t border-slate-100">
                        <td className="px-4 py-3 font-medium text-slate-800">{share.order.number}</td>
                        <td className="px-4 py-3">{share.payment.methodName}{share.payment.sandbox && <p className="text-xs text-amber-600">Test mode</p>}</td>
                        <td className="hidden px-4 py-3 md:table-cell">{day(share.payment.paidAt)}</td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-800">{rupees(share.amount)}{share.order.refunded > 0 && <p className="text-xs">{rupees(share.order.refunded)} refunded</p>}</td>
                        <td className="hidden px-4 py-3 tabular-nums lg:table-cell">{rupees(share.platformFee)}</td>
                        <td className="hidden whitespace-nowrap px-4 py-3 font-medium tabular-nums text-slate-800 sm:table-cell">{rupees(share.storeAmount)}</td>
                        <td className="px-4 py-3"><Settled share={share} /></td>
                    </tr>
                )}
            />
            {own.data && (own.data.total > 0 || own.query.q) && (
                <div className="mt-10">
                    <TableCard
                        title="Payments to your own account"
                        list={own}
                        noun="payments"
                        filters={[{ name: 'status', label: 'Any status', options: [...Object.entries(paymentStates).map(([value, label]) => ({ value, label })), { value: 'REFUND', label: 'To refund' }] }, method]}
                        columns={[{ label: 'Order' }, { label: 'Method' }, { label: 'Amount', sort: 'amount', desc: true }, { label: 'Status' }, { label: 'Started', sort: 'created', desc: true, className: 'hidden md:table-cell' }]}
                        empty="No payments"
                        renderRow={(row) => (
                            <tr key={row.id} onClick={() => setPayment(row)} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50/70">
                                <td className="px-4 py-3"><button type="button" className="font-medium text-slate-800 hover:text-green-700">{row.purchase.number}</button></td>
                                <td className="px-4 py-3">{row.methodName}</td>
                                <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-800">{rupees(row.amount)}</td>
                                <td className="px-4 py-3"><StatusPill value={paymentStates[row.status]} tone={paymentTones[row.status]} />{row.refundDue > 0 && <p className="mt-1 text-xs font-medium text-amber-700">Refund {rupees(row.refundDue)}</p>}</td>
                                <td className="hidden px-4 py-3 md:table-cell">{day(row.createdAt)}</td>
                            </tr>
                        )}
                    />
                </div>
            )}

            {selected && <ProviderDrawer store provider={selected} path={`${BASE}/${selected.key}`} onClose={() => setOpen(null)} onRemove={selected.fields.some(({ filled }) => filled) ? async () => { if (await remove(selected)) setOpen(null) } : undefined} />}
            {payment && <PaymentDrawer payment={payment} base="/api/vendor" onClose={() => setPayment(null)} />}
        </div>
    )
}
