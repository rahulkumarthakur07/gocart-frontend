'use client'
import { useEffect, useState } from "react"
import Avatar from "@/components/Avatar"
import Drawer, { Fact, drawerField } from "@/components/dashboard/Drawer"
import StatusPill from "@/components/dashboard/StatusPill"
import TableCard from "@/components/dashboard/TableCard"
import Conversation, { MessageFields, ticketTime, ticketTones } from "@/components/support/Conversation"
import { announceChange, api } from "@/lib/api"
import { dateFilter } from "@/lib/filters"
import { useList } from "@/lib/list"
import { notify } from "@/lib/notify"
import { useOpen } from "@/lib/open-param"

const columns = [
    { label: 'Ticket', sort: 'number', desc: true },
    { label: 'Store', sort: 'store' },
    { label: 'Category', className: 'hidden lg:table-cell' },
    { label: 'Status', sort: 'status' },
    { label: 'Assigned to', className: 'hidden xl:table-cell' },
    { label: 'Created', sort: 'created', desc: true, className: 'hidden xl:table-cell' },
    { label: 'Updated', sort: 'updated', desc: true, className: 'hidden md:table-cell' },
]
const options = (names = {}) => Object.entries(names).map(([value, label]) => ({ value, label }))
const EMPTY = { message: '', images: [] }

const TicketDrawer = ({ id, onClose }) => {
    const [ticket, setTicket] = useState(null)
    const [failed, setFailed] = useState('')
    const [reply, setReply] = useState(EMPTY)
    const [next, setNext] = useState('WAITING_FOR_VENDOR')
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        // Opening it marks it as read, so the count in the menu loads again.
        api(`/api/admin/support/${id}`).then((data) => { setTicket(data); if (data.unread) announceChange() }).catch((error) => setFailed(error.message))
    }, [id])

    const run = async (request, loading, done) => {
        setSaving(true)
        const saved = await notify(request, loading, done)
        setSaving(false)
        if (saved) setTicket(saved)
        return saved
    }
    const change = (body) => run(api(`/api/admin/support/${id}`, { method: 'PATCH', body }), 'Saving...', 'Ticket updated')
    const send = async () => {
        if (await run(api(`/api/admin/support/${id}/messages`, { method: 'POST', body: { ...reply, status: next } }), 'Sending...', 'Reply sent')) setReply(EMPTY)
    }

    return (
        <Drawer wide title={ticket ? `#${ticket.number} ${ticket.subject}` : 'Ticket'} text={ticket?.categories[ticket.category]} onClose={onClose} saving={saving} dirty={Boolean(reply.message || reply.images.length)} {...(ticket && { onSubmit: send, submitLabel: 'Send reply' })}>
            {!ticket ? <p className="py-20 text-center text-slate-400">{failed || 'Loading...'}</p> : (
                <div className="space-y-6">
                    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                        <Avatar src={ticket.store.logo} name={ticket.store.name} size={44} className="rounded-md" />
                        <dl className="grid min-w-0 flex-1 grid-cols-2 gap-3">
                            <Fact label="Store">{ticket.store.name} (@{ticket.store.username})</Fact>
                            <Fact label="Owner">{ticket.store.user.name}</Fact>
                            <Fact label="Email"><a href={`mailto:${ticket.store.email || ticket.store.user.email}`} className="text-green-700 hover:underline">{ticket.store.email || ticket.store.user.email}</a></Fact>
                            <Fact label="Phone">{ticket.store.contact || '—'}</Fact>
                        </dl>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">Status
                            <select value={ticket.status} disabled={saving} onChange={(e) => change({ status: e.target.value })} className={drawerField}>{options(ticket.statuses).map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select>
                        </label>
                        <label className="block">Assigned to
                            <select value={ticket.assignedTo?.id ?? ''} disabled={saving} onChange={(e) => change({ assignedToId: e.target.value || null })} className={drawerField}>
                                <option value="">Nobody</option>
                                {ticket.staff.map(({ id: value, name }) => <option key={value} value={value}>{name}</option>)}
                            </select>
                        </label>
                    </div>
                    <Conversation ticket={ticket} side="admin" />
                    <div className="border-t border-slate-100 pt-5">
                        <MessageFields label="Your reply" value={reply} onChange={setReply} disabled={saving} />
                        <label className="mt-4 block">Then set the status to
                            <select value={next} onChange={(e) => setNext(e.target.value)} className={drawerField}>{options(ticket.statuses).map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select>
                        </label>
                    </div>
                </div>
            )}
        </Drawer>
    )
}

export default function AdminSupport() {
    const list = useList('/api/admin/support', { sort: 'updated', dir: 'desc' })
    const { data } = list
    const [open, setOpen] = useOpen()
    const done = ['RESOLVED', 'CLOSED']
    const counts = data && { ...data.counts, ACTIVE: Object.entries(data.counts).reduce((sum, [status, count]) => done.includes(status) ? sum : sum + count, 0) }
    // "All" would add the active ones twice.
    const status = { name: 'status', label: 'Any status', options: [{ value: 'ACTIVE', label: counts ? `Not resolved (${counts.ACTIVE})` : 'Not resolved' }, ...options(data?.statuses).map(({ value, label }) => ({ value, label: `${label} (${counts[value] ?? 0})` }))] }

    return (
        <>
            <TableCard
                list={list}
                noun="tickets"
                columns={columns}
                filters={[
                    status,
                    { name: 'category', label: 'Any category', options: options(data?.categories) },
                    { name: 'assigned', label: 'Assigned to anyone', options: [{ value: 'me', label: 'Me' }, { value: 'nobody', label: 'Nobody' }, ...(data?.staff ?? []).map(({ id, name }) => ({ value: id, label: name }))] },
                    dateFilter,
                ]}
                empty="No tickets yet"
                renderRow={(ticket) => (
                    <tr key={ticket.id} onClick={() => setOpen(ticket.id)} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50/70">
                        <td className="max-w-80 px-4 py-3">
                            <button type="button" className={`text-left text-slate-800 hover:text-green-700 ${ticket.unread ? 'font-semibold' : 'font-medium'}`}>{ticket.unread && <span className="mr-2 inline-block size-2 rounded-full bg-green-600 align-middle"><span className="sr-only">New: </span></span>}{ticket.subject}</button>
                            <p className="text-xs">#{ticket.number}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-800">{ticket.store.name}<p className="text-xs text-slate-400">{ticket.store.user.name}</p></td>
                        <td className="hidden px-4 py-3 lg:table-cell">{data.categories[ticket.category]}</td>
                        <td className="px-4 py-3"><StatusPill value={data.statuses[ticket.status]} tone={ticketTones[ticket.status]} label={data.statuses[ticket.status]} /></td>
                        <td className="hidden px-4 py-3 xl:table-cell">{ticket.assignedTo?.name ?? '—'}</td>
                        <td className="hidden whitespace-nowrap px-4 py-3 xl:table-cell">{ticketTime(ticket.createdAt)}</td>
                        <td className="hidden whitespace-nowrap px-4 py-3 md:table-cell">{ticketTime(ticket.updatedAt)}</td>
                    </tr>
                )}
            />
            {open && <TicketDrawer key={open} id={open} onClose={() => setOpen(null)} />}
        </>
    )
}
