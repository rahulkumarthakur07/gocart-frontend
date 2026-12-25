'use client'
import { useEffect, useRef, useState } from "react"
import { XIcon } from "lucide-react"
import OtpInput from "@/components/auth/OtpInput"
import { dialogLook } from "@/components/AddressModal"
import { api } from "@/lib/api"
import { checkoutError } from "@/lib/checkout"
import { maskPhone } from "@/lib/phone"

const CODE_LENGTH = 6

// Asks for the six digits that were sent to a phone. onVerified gets the checkout once the API
// has accepted them. resend asks for another code, and onSent gets the checkout of that one.
const CheckoutCode = ({ checkout, resend, onVerified, onSent, onClose, look = dialogLook }) => {
    const [code, setCode] = useState('')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [note, setNote] = useState('')
    // This code is used up or too old: only a new one helps.
    const [over, setOver] = useState(false)
    const [now, setNow] = useState(() => Date.now())
    const box = useRef(null)
    const latestClose = useRef(onClose)
    latestClose.current = busy ? () => {} : onClose

    useEffect(() => {
        const opener = document.activeElement
        const timer = setInterval(() => setNow(Date.now()), 1000)
        const onKey = (event) => event.key === 'Escape' && latestClose.current()
        document.addEventListener('keydown', onKey)
        return () => {
            clearInterval(timer)
            document.removeEventListener('keydown', onKey)
            opener?.focus?.()
        }
    }, [])
    // The first box again after a wrong or a new code.
    useEffect(() => {
        if (!busy && !code && !over) box.current?.querySelector('input')?.focus()
    }, [busy, code, over])

    const wait = Math.max(0, Math.ceil((checkout.resendAt - now) / 1000))
    const expired = over || checkout.until <= now

    const verify = async (event) => {
        event.preventDefault()
        if (busy || expired) return
        if (code.length < CODE_LENGTH) return setError(`Enter the ${CODE_LENGTH} digits from the SMS`)
        setBusy(true)
        setError('')
        setNote('')
        try {
            const { expiresAt } = await api('/api/checkout/phone/verify', { method: 'POST', body: { verificationId: checkout.id, code } })
            onVerified({ ...checkout, verified: true, until: new Date(expiresAt).getTime() })
        } catch (failed) {
            // The answer to an earlier try got lost, but it was the right code.
            if (failed.data?.reason === 'code_used') return onVerified({ ...checkout, verified: true, until: Date.now() + 60_000 })
            setError(checkoutError(failed))
            if (['code_expired', 'too_many_tries'].includes(failed.data?.reason)) setOver(true)
            if (failed.status) setCode('')
            setBusy(false)
        }
    }

    const askAgain = async () => {
        if (busy || wait) return
        setBusy(true)
        setError('')
        setNote('')
        try {
            onSent(await resend())
            setCode('')
            setOver(false)
            setNote('We sent a new code. The older one does not work any more.')
        } catch (failed) {
            setError(checkoutError(failed))
        }
        setBusy(false)
    }

    return (
        <form ref={box} onSubmit={verify} role="dialog" aria-modal="true" aria-label="Confirm your phone number" className={`fixed inset-0 z-50 backdrop-blur flex justify-center ${look.overlay}`}>
            <div className={`flex w-full flex-col ${look.box}`}>
                <h2 className={look.heading}>Confirm your <span className={look.accent}>Phone</span></h2>
                <p>We sent an SMS with a {CODE_LENGTH}-digit code to <b className="whitespace-nowrap font-medium">+977 {maskPhone(checkout.phone)}</b>. Enter it to place your order.</p>
                <OtpInput length={CODE_LENGTH} value={code} onChange={(value) => { setCode(value); setError('') }} disabled={busy || expired} />
                <div aria-live="polite" className="text-sm empty:hidden">
                    {error ? <p className="text-red-500">{error}</p> : expired ? <p className="text-red-500">This code has expired. Ask for a new one.</p> : note && <p className="text-green-600">{note}</p>}
                </div>
                <button disabled={busy || expired} className={`text-white active:scale-95 transition-all disabled:opacity-60 ${look.button}`}>{busy ? 'One moment...' : 'Confirm and place order'}</button>
                <div className="flex flex-wrap justify-between gap-3 text-sm">
                    <button type="button" disabled={busy || wait > 0} onClick={askAgain} className="text-green-600 disabled:text-slate-400">{wait ? `New code in ${wait} s` : 'Send a new code'}</button>
                    <button type="button" disabled={busy} onClick={onClose} className="text-slate-500 hover:underline">Change phone number</button>
                </div>
                <button type="button" aria-label="Close" onClick={() => latestClose.current()} className="absolute top-5 right-5 text-slate-500 hover:text-slate-700"><XIcon size={30} /></button>
            </div>
        </form>
    )
}

// Sends a code by SMS and returns the checkout it is for. order is what is about to be placed:
// { phone, email, cart, address or addressId }. Without an SMS it is verified at once, when the
// account has confirmed this number before. previousId is that of the code before.
export async function sendCode(order, previousId) {
    const { verificationId, phone, verified = false, expiresIn, resendIn } = await api('/api/checkout/phone', { method: 'POST', body: { ...order, previousId } })
    return { id: verificationId, phone, verified, until: Date.now() + expiresIn * 1000, resendAt: Date.now() + resendIn * 1000 }
}

export default CheckoutCode
