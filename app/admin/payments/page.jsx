'use client'
import { useState } from "react"
import PaymentDrawer from "@/components/providers/PaymentDrawer"
import StatusPill from "@/components/dashboard/StatusPill"
import TableCard from "@/components/dashboard/TableCard"
import { dateFilter } from "@/lib/filters"
import { useList } from "@/lib/list"
import { onlineOptions, paymentStates, paymentTones, rupees } from "@/lib/payments"

const columns = [
    { label: 'Order' },
    { label: 'Method' },
    { label: 'Amount', sort: 'amount', desc: true },
    { label: 'Stores', className: 'hidden lg:table-cell' },
    { label: 'Status' },
    { label: 'Started', sort: 'created', desc: true, className: 'hidden md:table-cell' },
]
const filters = [
    { name: 'status', label: 'Any status', options: [...Object.entries(paymentStates).map(([value, label]) => ({ value, label })), { value: 'REFUND', label: 'To refund' }] },
    { name: 'method', label: 'Any method', options: onlineOptions },
    { name: 'settled', label: 'Paid out or not', options: [{ value: 'no', label: 'Stores not paid yet' }] },
    dateFilter,
]

export default function AdminPayments() {
    const list = useList('/api/admin/payments', { sort: 'created', dir: 'desc' })
    const [open, setOpen] = useState(null)

    return (
        <>
            <p className="mb-4 text-sm text-slate-500">Every try to pay online. A payment only counts as paid once the provider has said so to our server.</p>
            <TableCard
                list={list}
                noun="payments"
                columns={columns}
                filters={filters}
                empty="No online payments yet"
                renderRow={(payment) => (
                    <tr key={payment.id} onClick={() => setOpen(payment)} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50/70">
                        <td className="px-4 py-3"><button type="button" className="font-medium text-slate-800 hover:text-green-700">{payment.purchase.number}</button><p className="text-xs">{payment.purchase.name}</p></td>
                        <td className="px-4 py-3 text-slate-800">{payment.methodName}{payment.sandbox && <p className="text-xs text-amber-600">Test mode</p>}</td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums text-slate-800">{rupees(payment.amount)}</td>
                        <td className="hidden max-w-60 truncate px-4 py-3 lg:table-cell">{payment.shares.map(({ store }) => store.name).join(', ')}</td>
                        <td className="px-4 py-3"><StatusPill value={paymentStates[payment.status]} tone={paymentTones[payment.status]} />{payment.refundDue > 0 && <p className="mt-1 text-xs font-medium text-amber-700">Refund {rupees(payment.refundDue)}</p>}</td>
                        <td className="hidden whitespace-nowrap px-4 py-3 md:table-cell">{new Date(payment.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</td>
                    </tr>
                )}
            />
            {open && <PaymentDrawer payment={open} base="/api/admin" onClose={() => setOpen(null)} />}
        </>
    )
}
