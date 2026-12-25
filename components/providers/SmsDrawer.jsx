'use client'
import { useState } from "react"
import PasswordInput from "@/components/PasswordInput"
import PhoneInput from "@/components/PhoneInput"
import Drawer, { drawerField } from "@/components/dashboard/Drawer"
import Toggle from "@/components/dashboard/Toggle"
import { api } from "@/lib/api"
import { notify } from "@/lib/notify"

// EK Message: the account, which news goes out by SMS, and a test.
const SmsDrawer = ({ settings, onClose }) => {
    const [form, setForm] = useState({ enabled: settings.enabled, apiKey: '', templateId: settings.templateId, senderId: settings.senderId, news: settings.news, adminPhone: settings.adminPhone })
    const [dirty, setDirty] = useState(false)
    const [saving, setSaving] = useState(false)
    const [testTo, setTestTo] = useState('')
    const set = (change) => { setForm({ ...form, ...change }); setDirty(true) }
    const groups = [...new Set(settings.newsOptions.map(({ group }) => group))].map((group) => [group, settings.newsOptions.filter((option) => option.group === group)])

    const save = async () => {
        setSaving(true)
        const saved = await notify(api('/api/admin/sms', { method: 'PUT', body: form }), 'Saving...', 'SMS settings saved')
        setSaving(false)
        if (saved) onClose()
    }
    const test = async () => {
        setSaving(true)
        await notify(api('/api/admin/sms/test', { method: 'POST', body: { phone: testTo } }), 'Sending SMS...', 'EK Message took the SMS. It arrives in a moment.')
        setSaving(false)
    }

    return (
        <Drawer title="EK Message" text="Codes and news by SMS" onClose={onClose} onSubmit={save} saving={saving} dirty={dirty} wide>
            <div className="space-y-5">
                <div className="flex items-center gap-3 text-slate-800"><Toggle checked={form.enabled} onChange={(e) => set({ enabled: e.target.checked })} label="Use EK Message" /><p>Send SMS</p></div>
                <p>Guests confirm their number by SMS at the checkout, so without SMS they cannot order.</p>
                <div>
                    <label htmlFor="sms-key">API key</label>
                    <PasswordInput id="sms-key" value={form.apiKey} onChange={(e) => set({ apiKey: e.target.value })} autoComplete="off" maxLength={300} placeholder={settings.hasApiKey ? 'Saved. Leave blank to keep it.' : ''} className={drawerField} />
                    {settings.keyFromServer && <p className="mt-1 text-xs">The key set on the server is in use. One you enter here takes its place.</p>}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">Template ID<input value={form.templateId} onChange={(e) => set({ templateId: e.target.value })} maxLength={100} autoComplete="off" className={drawerField} /><span className="mt-1 block text-xs">Of an approved template with the code in it. Optional.</span></label>
                    <label className="block">Sender ID<input value={form.senderId} onChange={(e) => set({ senderId: e.target.value })} maxLength={11} autoComplete="off" className={drawerField} /><span className="mt-1 block text-xs">Only if EK Message gave you one.</span></label>
                </div>

                <fieldset className="rounded-xl border border-slate-200 p-4">
                    <legend className="px-1 font-medium text-slate-800">News by SMS</legend>
                    <p>Next to the emails. Every SMS costs money, so choose what you need. Codes are always sent.</p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                        {groups.map(([group, options]) => (
                            <div key={group}>
                                <p className="font-medium text-slate-700">{group}</p>
                                {options.map(({ key, label }) => (
                                    <label key={key} className="mt-1.5 flex items-center gap-2 text-slate-700"><input type="checkbox" checked={form.news.includes(key)} onChange={() => set({ news: form.news.includes(key) ? form.news.filter((item) => item !== key) : [...form.news, key] })} className="accent-green-700" /> {label}</label>
                                ))}
                            </div>
                        ))}
                    </div>
                    <div className="mt-4">
                        <label htmlFor="sms-admin">Number for the news of admins</label>
                        <PhoneInput mobile nepalOnly id="sms-admin" value={form.adminPhone} onChange={(adminPhone) => set({ adminPhone })} className="mt-1 h-9.5 rounded-lg border border-slate-200 focus-within:border-green-600" />
                    </div>
                </fieldset>

                <section className="rounded-xl bg-slate-50 p-4">
                    <h3 className="font-medium text-slate-800">Test SMS</h3>
                    <p className="mt-1">Sends a made-up code with the saved details. {dirty && 'Save your changes first.'}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                        <PhoneInput mobile nepalOnly id="sms-test" aria-label="Number for the test" value={testTo} onChange={setTestTo} className="h-9.5 min-w-56 flex-1 rounded-lg border border-slate-200 bg-white focus-within:border-green-600" />
                        <button type="button" disabled={saving || dirty || !testTo || !settings.hasApiKey} onClick={test} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-700 hover:bg-slate-100 disabled:opacity-50">Send test SMS</button>
                    </div>
                </section>
            </div>
        </Drawer>
    )
}

export default SmsDrawer
