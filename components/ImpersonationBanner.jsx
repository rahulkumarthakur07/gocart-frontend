'use client'
import { useEffect, useState } from "react"
import { EyeIcon } from "lucide-react"
import toast from "react-hot-toast"
import { endImpersonation, getImpersonation } from "@/lib/auth-client"
import { useNavigate } from "@/lib/navigation"

// Stays on top of every page while an admin works in the store of a vendor.
const ImpersonationBanner = () => {
    const navigate = useNavigate()
    const [session, setSession] = useState(null)
    const [busy, setBusy] = useState(false)

    useEffect(() => {
        const sync = () => setSession(getImpersonation()?.impersonation ?? null)
        sync()
        window.addEventListener('gocart-auth', sync)
        window.addEventListener('storage', sync)
        return () => {
            window.removeEventListener('gocart-auth', sync)
            window.removeEventListener('storage', sync)
        }
    }, [])

    useEffect(() => {
        if (!session) return
        const over = async () => {
            if (!getImpersonation()) return
            await endImpersonation({ over: true })
            toast('The session in the store has ended. You are yourself again.')
            navigate('/admin/stores')
        }
        const timer = setTimeout(over, Math.max(0, new Date(session.expiresAt) - Date.now()))
        window.addEventListener('gocart-impersonation-over', over)
        return () => {
            clearTimeout(timer)
            window.removeEventListener('gocart-impersonation-over', over)
        }
    }, [session?.id])

    if (!session) return null

    const until = new Date(session.expiresAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    const exit = async () => {
        setBusy(true)
        const told = await endImpersonation()
        if (!told) toast(`You are yourself again. The other session could not be closed, so it ends by itself at ${until}.`)
        navigate('/admin/stores')
        setBusy(false)
    }

    return (
        <div role="status" className="z-40 flex shrink-0 flex-wrap items-center justify-center gap-x-4 gap-y-2 bg-amber-400 px-4 py-2 text-sm text-slate-900">
            <p className="flex items-center gap-2"><EyeIcon size={16} className="shrink-0" /> <span>You are viewing <b className="font-semibold">{session.storeName}</b> as {session.vendorName}. What you change is recorded. Until {until}.</span></p>
            <button type="button" disabled={busy} onClick={exit} className="rounded-lg bg-slate-900 px-3 py-1.5 font-medium text-white hover:bg-slate-700 disabled:opacity-60">Exit Impersonation</button>
        </div>
    )
}

export default ImpersonationBanner
