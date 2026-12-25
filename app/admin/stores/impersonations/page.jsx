'use client'
import { useState } from "react"
import AdminTabs from "@/components/admin/AdminTabs"
import Drawer, { Fact } from "@/components/dashboard/Drawer"
import StatusPill from "@/components/dashboard/StatusPill"
import TableCard from "@/components/dashboard/TableCard"
import { dateFilter } from "@/lib/filters"
import { useList } from "@/lib/list"

const columns = [
    { label: 'Admin', sort: 'admin' },
    { label: 'Store', sort: 'store' },
    { label: 'Started', sort: 'started', desc: true },
    { label: 'Ended', className: 'hidden md:table-cell' },
    { label: 'Changes', className: 'hidden sm:table-cell' },
]
const when = (date) => new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const verbs = { POST: 'Added', PUT: 'Saved', PATCH: 'Changed', DELETE: 'Deleted' }
const ended = (row) => row.endedAt ? when(row.endedAt) : <StatusPill value="Open now" tone="pending" />

export default function Impersonations() {
    const list = useList('/api/admin/impersonations', { sort: 'started', dir: 'desc' })
    const [open, setOpen] = useState(null)

    return (
        <>
            <AdminTabs group="Vendors" />
            <TableCard
                list={list}
                noun="sessions"
                columns={columns}
                filters={[dateFilter]}
                empty="No admin has worked in a store yet"
                renderRow={(row) => (
                    <tr key={row.id} onClick={() => setOpen(row)} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50/70">
                        <td className="px-4 py-3"><button type="button" className="text-left font-medium text-slate-800 hover:text-green-700">{row.adminName}</button></td>
                        <td className="px-4 py-3 text-slate-800">{row.storeName}<p className="text-xs text-slate-400">as {row.vendorName}</p></td>
                        <td className="whitespace-nowrap px-4 py-3">{when(row.startedAt)}</td>
                        <td className="hidden whitespace-nowrap px-4 py-3 md:table-cell">{ended(row)}</td>
                        <td className="hidden px-4 py-3 sm:table-cell">{row.changes}</td>
                    </tr>
                )}
            />
            {open && (
                <Drawer title={open.storeName} text={`${open.adminName} as ${open.vendorName}`} onClose={() => setOpen(null)}>
                    <dl className="grid grid-cols-2 gap-4"><Fact label="Started">{when(open.startedAt)}</Fact><Fact label="Ended">{ended(open)}</Fact></dl>
                    <h3 className="mt-6 font-medium text-slate-800">Changes</h3>
                    {!open.actions.length && <p className="mt-2">Nothing was changed.</p>}
                    <ul className="mt-2 divide-y divide-slate-100">
                        {open.actions.map((action) => (
                            <li key={action.id} className="py-2.5">
                                <p className="break-words text-slate-800">{verbs[action.method] || action.method}: {action.path.replace(/^\/api\/(vendor\/)?/, '')}</p>
                                <p className="text-xs">{when(action.createdAt)}{action.status >= 400 && ', refused'}</p>
                            </li>
                        ))}
                    </ul>
                    {open.changes > open.actions.length && <p className="mt-3 text-xs">The last {open.actions.length} of {open.changes}.</p>}
                </Drawer>
            )}
        </>
    )
}
