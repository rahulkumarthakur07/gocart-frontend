'use client'
import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import Link from "@/components/Link"
import Loading from "@/components/Loading"
import Required from "@/components/Required"
import StatusPill from "@/components/dashboard/StatusPill"
import Toggle from "@/components/dashboard/Toggle"
import ProviderLogo from "@/components/providers/logos"
import { api } from "@/lib/api"
import { sendTestEvent } from "@/lib/ga"
import { useLoaded } from "@/lib/loaded"
import { notify } from "@/lib/notify"

const PATH = '/api/vendor/integrations/ga4/settings'
const FORMAT = 'G-[A-Za-z0-9]{6,15}'

export default function StoreGoogleAnalytics() {
    const { data: list, failed } = useLoaded('/api/vendor/integrations')
    const item = list?.integrations.find(({ key }) => key === 'ga4')
    const [saved, setSaved] = useState(null)
    const [form, setForm] = useState(null)
    const [busy, setBusy] = useState(false)

    useEffect(() => {
        if (!item?.allowed) return
        api(PATH).then((settings) => { setSaved(settings); setForm(settings) }).catch((error) => toast.error(error.message))
    }, [item?.allowed])

    if (failed) return <p className="py-20 text-center text-slate-400">{failed}</p>
    if (!list || (item?.allowed && !form)) return <Loading />
    if (!item?.allowed) return <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Google Analytics is not open for your store right now. <Link href="/store/integrations" className="font-medium text-green-700 underline">See Integrations</Link></p>

    const save = async (event) => {
        event.preventDefault()
        setBusy(true)
        const done = await notify(api(PATH, { method: 'PUT', body: form }), 'Saving...', form.enabled ? 'Google Analytics is on for your store' : 'Google Analytics is off')
        setBusy(false)
        if (!done) return
        setSaved(done)
        setForm(done)
    }
    const test = async () => {
        setBusy(true)
        const sent = await sendTestEvent(saved.measurementId)
        setBusy(false)
        if (sent) toast.success('Test event sent. In Google Analytics, open Admin, then DebugView, to see "yetiwize_test".', { duration: 8000 })
        else toast.error('Google could not be reached from this browser. An ad blocker may stop it.')
    }
    const status = saved.enabled ? ['Connected', 'on'] : saved.measurementId ? ['Disabled', 'off'] : ['Not connected', 'off']
    const changed = form.enabled !== saved.enabled || form.measurementId !== saved.measurementId

    return (
        <div className="grid items-start gap-6 text-sm text-slate-500 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <form onSubmit={save} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-3">
                    <ProviderLogo id="ga4" />
                    <h2 className="flex-1 text-base font-medium text-slate-800">Google Analytics 4</h2>
                    <StatusPill value={status[0]} tone={status[1]} />
                </div>
                <div className="flex items-center gap-3 text-slate-800"><Toggle checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} label="Send visits and sales to Google Analytics" /><p>Send visits and sales to Google Analytics</p></div>
                <label className="block">Measurement ID{form.enabled && <Required />}
                    <input value={form.measurementId} onChange={(e) => setForm({ ...form, measurementId: e.target.value.trim().toUpperCase() })} required={form.enabled} pattern={FORMAT} title="It looks like G-AB12CD34EF" maxLength={17} placeholder="G-XXXXXXXXXX" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-700 outline-none focus:border-green-400" />
                </label>
                <div className="flex flex-wrap gap-2">
                    <button disabled={busy || !changed} className="rounded-lg bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-60">Save</button>
                    <button type="button" disabled={busy || changed || !saved.measurementId} onClick={test} className="rounded-lg border border-slate-200 px-4 py-2 text-slate-700 hover:bg-slate-50 disabled:opacity-60">Send a test event</button>
                </div>
                <p className="text-xs">Google does not tell us whether an ID exists. The test sends one event, and you see it in your DebugView.</p>
            </form>

            <div className="space-y-6">
                <section className="rounded-xl border border-slate-200 bg-white p-5">
                    <h2 className="text-base font-medium text-slate-800">Set it up</h2>
                    <ol className="mt-3 list-decimal space-y-2 pl-5">
                        <li>Open <a href="https://analytics.google.com" target="_blank" rel="noopener noreferrer" className="text-green-700 hover:underline">analytics.google.com</a> and create a property. Choose NPR as its currency.</li>
                        <li>Add a web data stream with the address of your store page.</li>
                        <li>In the stream, open Enhanced measurement, then the settings of Page views, and turn off &quot;Page changes based on browser history events&quot;. Otherwise page views count twice.</li>
                        <li>Copy the Measurement ID here.</li>
                    </ol>
                </section>
                <section className="rounded-xl border border-slate-200 bg-white p-5">
                    <h2 className="text-base font-medium text-slate-800">What is sent</h2>
                    <p className="mt-2">Page views, product views, the cart, the steps of the checkout and orders of your own store only, without names, emails, phone numbers or addresses. Of a cart with several stores you get your own products.</p>
                    <p className="mt-2">An order is sent once: when it is paid online, or when a cash on delivery order is placed.</p>
                    <p className="mt-2">Visitors are asked first. Whoever says no is not counted, so the numbers are lower than in your own Analytics page.</p>
                </section>
            </div>
        </div>
    )
}
