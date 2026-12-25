'use client'
import { useState } from "react"
import toast from "react-hot-toast"
import StatusPill from "@/components/dashboard/StatusPill"
import Toggle from "@/components/dashboard/Toggle"
import ProviderLogo from "./logos"

export const statusNames = { CONNECTED: 'Connected', NOT_CONNECTED: 'Not connected', DISABLED: 'Disabled', CONFIGURATION_REQUIRED: 'Configuration required', CONNECTION_FAILED: 'Connection failed' }
const tones = { CONNECTED: 'on', CONFIGURATION_REQUIRED: 'pending', CONNECTION_FAILED: 'out_of_stock' }
const when = (date) => new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

// One service that can be connected. provider: { key, name, description, status, enabled, sandbox,
// lastOkAt, lastError, lastErrorAt }. Without onTest, onToggle or onConfigure that control is left out.
const ProviderCard = ({ provider, note, onToggle, onConfigure, configureLabel = 'Configure', onTest }) => {
    const { key, name, description, status, enabled, sandbox, byHand, lastOkAt, lastError, lastErrorAt, byPlatform } = provider
    // A store that has not connected an account of its own, but can use the one of the platform.
    const throughUs = byPlatform && !byHand && ['NOT_CONNECTED', 'DISABLED'].includes(status)
    const [busy, setBusy] = useState(false)

    const test = async () => {
        setBusy(true)
        try {
            const { ok, message } = await onTest()
            ;(ok ? toast.success : toast.error)(message)
        } catch (error) {
            toast.error(error.message)
        }
        setBusy(false)
    }

    return (
        <article aria-label={name} className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
            <div className="flex items-start gap-3">
                <ProviderLogo id={key} />
                <div className="min-w-0 flex-1">
                    <h3 className="text-base font-medium text-slate-800">{name}</h3>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {throughUs ? <StatusPill value="On through Yetiwize" label="On through Yetiwize" tone="on" /> : <StatusPill value={byHand && enabled ? 'Entered by hand' : statusNames[status]} tone={tones[status] || 'off'} />}
                        {sandbox && <StatusPill value="Test mode" tone="pending" />}
                    </div>
                </div>
                {onToggle && <Toggle checked={enabled} onChange={onToggle} label={`Turn ${name} on or off`} />}
            </div>
            <p className="mt-4 flex-1">{description}</p>
            {note && <p className="mt-3 text-xs">{note}</p>}
            {lastError && status === 'CONNECTION_FAILED' && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-red-700">{lastError}{lastErrorAt && <span className="block text-xs">{when(lastErrorAt)}</span>}</p>}
            {!byHand && !throughUs && lastOkAt !== undefined && <p className="mt-3 text-xs">{lastOkAt ? `Last successful connection: ${when(lastOkAt)}` : 'No successful connection yet'}</p>}
            {(onConfigure || onTest) && (
                <div className="mt-4 flex flex-wrap gap-2">
                    {onConfigure && <button type="button" onClick={onConfigure} className="rounded-lg bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800">{configureLabel}</button>}
                    {onTest && <button type="button" disabled={busy} onClick={test} className="rounded-lg border border-slate-200 px-4 py-2 text-slate-700 hover:bg-slate-50 disabled:opacity-60">{busy ? 'Testing...' : 'Test connection'}</button>}
                </div>
            )}
        </article>
    )
}

export const ProviderSection = ({ title, text, children }) => (
    <section className="mb-10">
        <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
        {text && <p className="mt-1 max-w-3xl text-sm text-slate-500">{text}</p>}
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{children}</div>
    </section>
)

export default ProviderCard
