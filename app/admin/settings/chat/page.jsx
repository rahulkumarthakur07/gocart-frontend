'use client'
import { useEffect, useState } from "react"
import Loading from "@/components/Loading"
import Required from "@/components/Required"
import AdminTabs from "@/components/admin/AdminTabs"
import Toggle from "@/components/dashboard/Toggle"
import { api } from "@/lib/api"
import { notify } from "@/lib/notify"

const field = "mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-700 outline-none focus:border-green-400"

export default function LiveChatSettings() {
    const [form, setForm] = useState(null)
    const [failed, setFailed] = useState('')
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        api('/api/admin/site-chat').then(setForm).catch((error) => setFailed(error.message))
    }, [])

    if (failed) return <p className="py-20 text-center text-slate-400">{failed}</p>
    if (!form) return <Loading />

    const save = async (event) => {
        event.preventDefault()
        setSaving(true)
        const saved = await notify(api('/api/admin/site-chat', { method: 'PUT', body: form }), 'Saving...', form.enabled ? 'The chat is on the landing page' : 'Saved. The chat is off.')
        setSaving(false)
        if (saved) setForm(saved)
    }

    return (
        <div className="text-sm text-slate-500">
            <AdminTabs group="Settings" />
            <form onSubmit={save} className="max-w-xl space-y-5 rounded-xl border border-slate-200 bg-white p-5">
                <div>
                    <h2 className="text-base font-medium text-slate-800">Live chat with tawk.to</h2>
                    <p className="mt-1">Shown on the landing page only, not in stores, dashboards or the checkout. A change counts from the next visit.</p>
                </div>
                <div className="flex items-center gap-3 text-slate-800"><Toggle checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} label="Show the chat" /><p>Show the chat on the landing page</p></div>
                <label className="block">Property ID{form.enabled && <Required />}<input value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value.trim() })} maxLength={40} required={form.enabled} placeholder="5f1a2b3c4d5e6f7a8b9c0d1e" className={field} /></label>
                <label className="block">Widget ID{form.enabled && <Required />}<input value={form.widgetId} onChange={(e) => setForm({ ...form, widgetId: e.target.value.trim() })} maxLength={40} required={form.enabled} placeholder="1h9abcdef" className={field} /></label>
                <p className="text-xs">In tawk.to, open Administration, then Chat Widget. The direct chat link ends with both: tawk.to/chat/property/widget. You answer chats in the tawk.to app.</p>
                <button disabled={saving} className="rounded-lg bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-60">Save</button>
            </form>
        </div>
    )
}
