'use client'
import { useEffect, useState } from "react"
import Link from "@/components/Link"
import Loading from "@/components/Loading"
import AdminTabs from "@/components/admin/AdminTabs"
import { api } from "@/lib/api"
import { useLoaded } from "@/lib/loaded"
import { notify } from "@/lib/notify"

const methods = [
    { value: 'EMAIL', name: 'Email OTP', text: 'A code goes to the email address.', ready: 'emailReady', missing: 'Email is not set up yet.', href: '/admin/settings' },
    { value: 'SMS', name: 'SMS OTP', text: 'A code goes to the mobile number. A number that is confirmed once needs no SMS at the checkout.', ready: 'smsReady', missing: 'SMS is not set up yet, or it is off.', href: '/admin/settings/integrations' },
]

export default function VerificationSettings() {
    const { data, failed } = useLoaded('/api/admin/verification')
    const [chosen, setChosen] = useState(null)
    const [saving, setSaving] = useState(false)
    useEffect(() => { if (data) setChosen(data.registrationMethod) }, [data])

    if (!data || !chosen) return failed ? <p className="py-20 text-center text-slate-400">{failed}</p> : <Loading />

    const save = async (event) => {
        event.preventDefault()
        setSaving(true)
        await notify(api('/api/admin/verification', { method: 'PUT', body: { registrationMethod: chosen } }), 'Saving...', 'Saved. It counts for every new registration.')
        setSaving(false)
    }

    return (
        <div className="text-sm text-slate-500">
            <AdminTabs group="Settings" />
            <form onSubmit={save} className="max-w-xl rounded-xl border border-slate-200 bg-white p-5">
                <fieldset>
                    <legend className="text-base font-medium text-slate-800">Customer Registration Verification Method</legend>
                    <p className="mt-1">How a new customer proves who they are.</p>
                    <div className="mt-5 space-y-3">
                        {methods.map(({ value, name, text, ready, missing, href }) => (
                            <label key={value} className={`flex gap-3 rounded-xl border p-4 ${chosen === value ? 'border-green-600 bg-green-50' : 'border-slate-200'} ${data[ready] || chosen === value ? 'cursor-pointer' : 'opacity-80'}`}>
                                <input type="radio" name="method" checked={chosen === value} disabled={!data[ready] && data.registrationMethod !== value} onChange={() => setChosen(value)} className="mt-1 accent-green-700" />
                                <span>
                                    <span className="font-medium text-slate-800">{name}</span>
                                    <span className="mt-0.5 block">{text}</span>
                                    {!data[ready] && <span className="mt-1 block text-amber-700">{missing} <Link href={href} className="font-medium underline">Set it up</Link></span>}
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
                <button disabled={saving || chosen === data.registrationMethod} className="mt-6 rounded-lg bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-60">Save</button>
            </form>
        </div>
    )
}
