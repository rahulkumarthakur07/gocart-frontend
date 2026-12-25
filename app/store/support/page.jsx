'use client'
import { useEffect, useState } from "react"
import Drawer, { drawerField } from "@/components/dashboard/Drawer"
import PageAction from "@/components/dashboard/PageAction"
import StatusPill from "@/components/dashboard/StatusPill"
import TableCard from "@/components/dashboard/TableCard"
import Required from "@/components/Required"
import Conversation, { MessageFields, ticketTime, ticketTones } from "@/components/support/Conversation"
import { announceChange, api } from "@/lib/api"
import { useList } from "@/lib/list"
import { notify } from "@/lib/notify"
import { useOpen } from "@/lib/open-param"

const columns = [
    { label: 'Ticket', sort: 'number', desc: true },
    { label: 'Category', className: 'hidden md:table-cell' },
    { label: 'Status', sort: 'status' },
    { label: 'Created', sort: 'created', desc: true, className: 'hidden lg:table-cell' },
    { label: 'Updated', sort: 'updated', desc: true, className: 'hidden sm:table-cell' },
]
const EMPTY = { message: '', images: [] }
const options = (names = {}) => Object.entries(names).map(([value, label]) => ({ value, label }))

const NewTicket = ({ categories, onClose, onCreated }) => {
    const [form, setForm] = useState({ subject: '', category: '', ...EMPTY })
    const [saving, setSaving] = useState(false)

    const save = async () => {
        setSaving(true)
        const made = await notify(api('/api/vendor/support', { method: 'POST', body: form }), 'Sending...', 'Ticket created. We answer here and by email.')
        setSaving(false)
        if (made) onCreated(made.id)
    }

    return (
        <Drawer wide title="New ticket" text="Tell us what you need help with" onClose={onClose} onSubmit={save} submitLabel="Create ticket" saving={saving} dirty={Boolean(form.subject || form.message || form.images.length)}>
            <div className="space-y-5">
                <label className="block">Subject<Required /><input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} maxLength={150} required className={drawerField} /></label>
                <label className="block">Category<Required />
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required className={drawerField}>
                        <option value="" disabled>Choose a category</option>
                        {options(categories).map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                    </select>
                </label>
                <MessageFields label={<>Description<Required /></>} value={form} onChange={setForm} disabled={saving} />
                <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs">Never send passwords or API keys. We do not ask for them.</p>
            </div>
        </Drawer>
    )
}

const Ticket = ({ id, onClose }) => {
    const [ticket, setTicket] = useState(null)
    const [failed, setFailed] = useState('')
    const [reply, setReply] = useState(EMPTY)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        api(`/api/vendor/support/${id}`).then((data) => { setTicket(data); if (data.unread) announceChange() }).catch((error) => setFailed(error.message))
    }, [id])

    const send = async () => {
        setSaving(true)
        const saved = await notify(api(`/api/vendor/support/${id}/messages`, { method: 'POST', body: reply }), 'Sending...', 'Message sent')
        setSaving(false)
        if (!saved) return
        setTicket(saved)
        setReply(EMPTY)
    }
    const closed = ticket?.status === 'CLOSED'

    return (
        <Drawer wide title={ticket ? `#${ticket.number} ${ticket.subject}` : 'Ticket'} text={ticket?.categories[ticket.category]} onClose={onClose} saving={saving} dirty={Boolean(reply.message || reply.images.length)} {...(ticket && !closed && { onSubmit: send, submitLabel: 'Send' })}>
            {!ticket ? <p className="py-20 text-center text-slate-400">{failed || 'Loading...'}</p> : (
                <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <StatusPill value={ticket.statuses[ticket.status]} tone={ticketTones[ticket.status]} label={ticket.statuses[ticket.status]} />
                        <p className="text-xs">Created {ticketTime(ticket.createdAt)}, updated {ticketTime(ticket.updatedAt)}</p>
                    </div>
                    <Conversation ticket={ticket} side="store" />
                    {closed ? <p className="rounded-lg bg-slate-50 px-4 py-3">This ticket is closed. Open a new one if you still need help.</p>
                        : <div className="border-t border-slate-100 pt-5"><MessageFields label="Reply" value={reply} onChange={setReply} disabled={saving} /></div>}
                </div>
            )}
        </Drawer>
    )
}

export default function StoreSupport() {
    const list = useList('/api/vendor/support', { sort: 'updated', dir: 'desc' })
    const { data } = list
    // The id of a ticket, 'new', or null.
    const [open, setOpen] = useOpen()
    const button = <button type="button" onClick={() => setOpen('new')} className="whitespace-nowrap rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800">New ticket</button>

    return (
        <>
            <PageAction>{button}</PageAction>
            <TableCard
                list={list}
                noun="tickets"
                columns={columns}
                filters={[{ name: 'status', label: 'Any status', options: options(data?.statuses) }, { name: 'category', label: 'Any category', options: options(data?.categories) }]}
                empty={<span className="flex flex-col items-center gap-4">No tickets yet. Ask us anything about your store.{button}</span>}
                renderRow={(ticket) => (
                    <tr key={ticket.id} onClick={() => setOpen(ticket.id)} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                            <button type="button" className={`text-left text-slate-800 hover:text-green-700 ${ticket.unread ? 'font-semibold' : 'font-medium'}`}>{ticket.subject}</button>
                            <p className="text-xs">#{ticket.number}{ticket.unread && <span className="ml-2 font-medium text-green-700">New reply</span>}</p>
                        </td>
                        <td className="hidden px-4 py-3 md:table-cell">{data.categories[ticket.category]}</td>
                        <td className="px-4 py-3"><StatusPill value={data.statuses[ticket.status]} tone={ticketTones[ticket.status]} label={data.statuses[ticket.status]} /></td>
                        <td className="hidden whitespace-nowrap px-4 py-3 lg:table-cell">{ticketTime(ticket.createdAt)}</td>
                        <td className="hidden whitespace-nowrap px-4 py-3 sm:table-cell">{ticketTime(ticket.updatedAt)}</td>
                    </tr>
                )}
            />
            {open === 'new' ? <NewTicket categories={data?.categories} onClose={() => setOpen(null)} onCreated={setOpen} /> : open && <Ticket key={open} id={open} onClose={() => setOpen(null)} />}
        </>
    )
}
