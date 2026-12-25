'use client'
import { useState } from "react"
import { ExternalLinkIcon } from "lucide-react"
import PasswordInput from "@/components/PasswordInput"
import Drawer, { drawerField } from "@/components/dashboard/Drawer"
import Toggle from "@/components/dashboard/Toggle"
import { api } from "@/lib/api"
import { useLoaded } from "@/lib/loaded"
import { notify } from "@/lib/notify"

const access = { NONE: 'No store', SELECTED: 'Only the stores I choose', ALL: 'Every store' }
const abilities = { pay: 'Payments', refund: 'Full refunds from here', create: 'Book parcels', pickup: 'Ask for pickup', track: 'Follow parcels', cancel: 'Cancel parcels', label: 'Print labels' }

// Which stores may connect an account of their own.
const StorePicker = ({ value, onChange }) => {
    const [q, setQ] = useState('')
    const { data } = useLoaded(`/api/admin/stores?page=1&pageSize=100&sort=name&dir=asc${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ''}`)
    const toggle = (id) => onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id])
    return (
        <div className="mt-3 rounded-lg border border-slate-200 p-3">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search stores" aria-label="Search stores" className={drawerField} />
            <div className="mt-3 max-h-52 space-y-2 overflow-y-auto">
                {data?.items.map((store) => (
                    <label key={store.id} className="flex items-center gap-2 text-slate-700"><input type="checkbox" checked={value.includes(store.id)} onChange={() => toggle(store.id)} className="accent-green-700" /> {store.name}</label>
                ))}
                {data && !data.items.length && <p>No stores found</p>}
            </div>
            <p className="mt-2 text-xs">{value.length} chosen</p>
        </div>
    )
}

// The account with a provider: of the platform, or with `store` that of a vendor. path is where
// it is saved. Saved keys never come back from the API, only that there are some.
const ProviderDrawer = ({ provider, path, store, onClose, onRemove }) => {
    const { name, category, description, docs, onboarding, can, byHand, hasSandbox, fields } = provider
    const [form, setForm] = useState(() => ({
        enabled: provider.enabled, ...(hasSandbox && { sandbox: provider.sandbox }),
        ...Object.fromEntries(fields.map((field) => [field.key, field.value ?? ''])),
        ...(!store && { vendorAccess: provider.vendorAccess, storeIds: provider.storeIds, ...(category === 'payments' && { feePercent: provider.feePercent }) }),
    }))
    const [dirty, setDirty] = useState(false)
    const [saving, setSaving] = useState(false)
    const set = (change) => { setForm({ ...form, ...change }); setDirty(true) }

    const save = async () => {
        if (form.enabled && provider.enabled && provider.sandbox && form.sandbox === false && !confirm(`Turn off test mode? ${name} then uses real ${category === 'payments' ? 'money' : 'parcels'}.`)) return
        setSaving(true)
        // Saving tries the details out at the provider.
        const saved = await notify(api(path, { method: 'PUT', body: form }), 'Saving and trying it out...', `${name} saved`)
        setSaving(false)
        if (saved) onClose()
    }

    return (
        <Drawer title={name} text={description} onClose={onClose} onSubmit={save} saving={saving} dirty={dirty} wide>
            <div className="space-y-5">
                <div className="flex items-center gap-3 text-slate-800">
                    <Toggle checked={form.enabled} onChange={(e) => set({ enabled: e.target.checked })} label={`Use ${name}`} />
                    <p>{byHand ? 'Offer it as a courier' : store ? 'Use it in my store' : 'Use it on Yetiwize'}</p>
                </div>

                {fields.length > 0 && (
                    <fieldset className="space-y-4 rounded-xl border border-slate-200 p-4">
                        <legend className="px-1 font-medium text-slate-800">{store ? 'Your account' : 'The account of the platform'}</legend>
                        {!store && <p>Used for stores without an account of their own, and for carts with more than one store. Leave it empty if only stores connect.</p>}
                        {hasSandbox && (
                            <div>
                                <div className="flex items-center gap-3 text-slate-800"><Toggle checked={form.sandbox} onChange={(e) => set({ sandbox: e.target.checked })} label="Test mode" /><p>Test mode</p></div>
                                <p className="mt-1 text-xs">For the test account of {name}. No real {category === 'payments' ? 'money moves' : 'parcel is sent'}.</p>
                            </div>
                        )}
                        {fields.map((field) => (
                            <div key={field.key}>
                                <label htmlFor={`provider-${field.key}`}>{field.label}</label>
                                {field.secret
                                    ? <PasswordInput id={`provider-${field.key}`} value={form[field.key]} onChange={(e) => set({ [field.key]: e.target.value })} autoComplete="off" maxLength={300} placeholder={field.filled ? 'Saved. Leave blank to keep it.' : ''} className={drawerField} />
                                    : <input id={`provider-${field.key}`} value={form[field.key]} onChange={(e) => set({ [field.key]: e.target.value })} autoComplete="off" maxLength={300} className={drawerField} />}
                                {field.help && <p className="mt-1 text-xs">{field.help}</p>}
                            </div>
                        ))}
                    </fieldset>
                )}

                {!store && (
                    <fieldset className="rounded-xl border border-slate-200 p-4">
                        <legend className="px-1 font-medium text-slate-800">Stores</legend>
                        <label className="block">{byHand ? 'Who can offer this courier' : 'Who can connect an account of their own'}
                            <select value={form.vendorAccess} onChange={(e) => set({ vendorAccess: e.target.value })} className={drawerField}>
                                {Object.entries(access).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                        </label>
                        {form.vendorAccess === 'SELECTED' && <StorePicker value={form.storeIds} onChange={(storeIds) => set({ storeIds })} />}
                        {category === 'payments' && (
                            <label className="mt-4 block">Platform fee in percent
                                <input type="number" min={0} max={50} step="0.01" value={form.feePercent} onChange={(e) => set({ feePercent: e.target.value })} className={drawerField} />
                                <span className="mt-1 block text-xs">Of payments to the platform&apos;s account. It is written down with each payment. You pay the stores yourself and mark it under Payments.</span>
                            </label>
                        )}
                    </fieldset>
                )}

                <section className="rounded-xl bg-slate-50 p-4">
                    <h3 className="font-medium text-slate-800">How to get an account</h3>
                    <p className="mt-1">{onboarding}</p>
                    <a href={docs} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-green-700 hover:underline">Open the website of {name} <ExternalLinkIcon size={14} /></a>
                    <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                        {Object.entries(can).map(([key, yes]) => <li key={key} className={yes ? 'text-slate-700' : ''}>{abilities[key]}: {yes ? 'yes' : 'not supported'}</li>)}
                    </ul>
                </section>
                {onRemove && <button type="button" disabled={saving} onClick={onRemove} className="text-red-600 hover:underline">Disconnect and delete these details</button>}
            </div>
        </Drawer>
    )
}

export default ProviderDrawer
