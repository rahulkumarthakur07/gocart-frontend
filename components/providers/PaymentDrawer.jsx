'use client'
import { useState } from "react"
import Drawer, { Fact, drawerField } from "@/components/dashboard/Drawer"
import StatusPill from "@/components/dashboard/StatusPill"
import { api } from "@/lib/api"
import { notify } from "@/lib/notify"
import { paymentStates, paymentTones, rupees } from "@/lib/payments"

const when = (date) => date ? new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—'

const Settle = ({ share, disabled, onSave }) => {
    const [note, setNote] = useState('')
    if (share.settledAt) return <p className="mt-2 text-xs">Paid to the store {when(share.settledAt)}: {share.settledNote}. <button type="button" disabled={disabled} onClick={() => onSave('')} className="text-green-700 hover:underline">Undo</button></p>
    return (
        <div className="mt-2 flex gap-2">
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} aria-label={`How ${share.store.name} got its part`} placeholder="Bank transfer, date or number" className={`${drawerField} mt-0`} />
            <button type="button" disabled={disabled || !note.trim()} onClick={() => onSave(note)} className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 px-3 text-slate-700 hover:bg-slate-50 disabled:opacity-50">Mark paid out</button>
        </div>
    )
}

// One online payment. base: '/api/admin' or '/api/vendor'. Only admins pay stores their part.
const PaymentDrawer = ({ payment: first, base, onClose }) => {
    const [payment, setPayment] = useState(first)
    const [saving, setSaving] = useState(false)
    const [note, setNote] = useState('')
    const isAdmin = base === '/api/admin'
    const mayRefund = payment.refundDue > 0 && (isAdmin ? !payment.storeId : true)

    const run = async (path, options, loading, done) => {
        setSaving(true)
        const saved = await notify(api(`${base}${path}`, options), loading, done)
        setSaving(false)
        if (saved) setPayment(saved)
    }
    const check = () => run(`/payments/${payment.id}/check`, { method: 'POST' }, `Asking ${payment.methodName}...`, 'This is what they say')
    const refund = (body) => {
        if (body.byApi && !confirm(`Send ${rupees(payment.refundDue)} back through ${payment.methodName}?`)) return
        run(`/payments/${payment.id}/refund`, { method: 'POST', body }, 'Refunding...', body.byApi ? 'The money is on its way back' : 'Refund written down')
    }

    return (
        <Drawer wide title={payment.purchase.number} text={`${payment.methodName}, ${rupees(payment.amount)}`} onClose={onClose} saving={saving}>
            <div className="flex flex-wrap items-center gap-2">
                <StatusPill value={paymentStates[payment.status]} tone={paymentTones[payment.status]} />
                {payment.sandbox && <StatusPill value="Test mode" tone="pending" />}
                {payment.status !== 'PAID' && <button type="button" disabled={saving} onClick={check} className="ml-auto rounded-lg border border-slate-200 px-3 py-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-60">Ask {payment.methodName} again</button>}
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-4">
                <Fact label="Customer">{payment.purchase.name}</Fact>
                <Fact label="Paid to">{payment.store ? `${payment.store.name}, own account` : 'The platform'}</Fact>
                <Fact label="Our reference">{payment.reference}</Fact>
                <Fact label={`Number of ${payment.methodName}`}>{payment.transactionId || '—'}</Fact>
                <Fact label="Started">{when(payment.createdAt)}</Fact>
                <Fact label="Paid">{when(payment.paidAt)}</Fact>
            </dl>

            <h3 className="mt-6 font-medium text-slate-800">Orders in this payment</h3>
            <ul className="mt-2 divide-y divide-slate-100">
                {payment.shares.map((share) => (
                    <li key={share.id} className="py-3">
                        <p className="flex justify-between gap-3 text-slate-800"><span>{share.store.name}, {share.order.number}</span><span className="tabular-nums">{rupees(share.amount)}</span></p>
                        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <StatusPill value={share.order.status} />
                            {!payment.storeId && <span>Platform fee {rupees(share.platformFee)}, for the store {rupees(share.storeAmount)}</span>}
                        </div>
                        {isAdmin && !payment.storeId && payment.status === 'PAID' && !payment.needsRefund && share.storeAmount > 0 && share.order.status !== 'CANCELLED' && (
                            <Settle share={share} disabled={saving} onSave={(text) => run(`/payment-shares/${share.id}`, { method: 'PATCH', body: { note: text } }, 'Saving...', 'Saved')} />
                        )}
                    </li>
                ))}
            </ul>
            {!payment.storeId && payment.status === 'PAID' && isAdmin && <p className="mt-2 text-xs">Yetiwize does not move money to stores by itself. Pay them the way you agreed, then write it down here.</p>}

            {payment.refunds.length > 0 && (
                <>
                    <h3 className="mt-6 font-medium text-slate-800">Refunds</h3>
                    <ul className="mt-2 space-y-1">{payment.refunds.map((row) => <li key={row.id} className="flex justify-between gap-3"><span>{when(row.createdAt)}, {row.actor}{row.note && `: ${row.note}`}</span><span className="shrink-0 text-slate-800">{rupees(row.amount)}</span></li>)}</ul>
                </>
            )}
            {mayRefund && (
                <section className="mt-6 rounded-xl bg-amber-50 p-4 text-amber-900">
                    <h3 className="font-medium">{rupees(payment.refundDue)} has to go back</h3>
                    <p className="mt-1">{payment.needsRefund ? 'The money came when nothing was left to pay.' : 'An order in this payment was cancelled.'}</p>
                    {payment.canRefundByApi && <button type="button" disabled={saving} onClick={() => refund({ byApi: true })} className="mt-3 rounded-lg bg-slate-800 px-4 py-2 font-medium text-white disabled:opacity-60">Refund through {payment.methodName}</button>}
                    <p className="mt-3">{payment.canRefundByApi ? 'Or refund it' : 'Refund it'} in the dashboard of {payment.methodName}, then write down its number or date:</p>
                    <div className="mt-2 flex gap-2">
                        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} aria-label="Number or date of the refund" className={`${drawerField} mt-0 bg-white`} />
                        <button type="button" disabled={saving || !note.trim()} onClick={() => refund({ note })} className="shrink-0 rounded-lg border border-amber-300 bg-white px-3 text-slate-800 disabled:opacity-50">Write down</button>
                    </div>
                </section>
            )}
        </Drawer>
    )
}

export default PaymentDrawer
