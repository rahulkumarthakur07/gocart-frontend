'use client'
import { useEffect, useState } from "react"
import AuthShell, { Problem, link, submit } from "@/components/auth/AuthShell"
import OtpInput from "@/components/auth/OtpInput"
import { api } from "@/lib/api"

const later = (seconds) => Date.now() + seconds * 1000

// The code for an account that is not made yet. started is the answer of /api/auth/register.
// onDone gets { token, user }. onBack goes to the form again, with what went wrong if anything did.
const RegistrationCode = ({ started, onDone, onBack }) => {
    const [step, setStep] = useState({ ...started, resendAt: later(started.resendIn) })
    const [code, setCode] = useState('')
    const [busy, setBusy] = useState(false)
    const [problem, setProblem] = useState('')
    const [note, setNote] = useState('')
    const [over, setOver] = useState(false)
    const [now, setNow] = useState(() => Date.now())
    const bySms = step.channel === 'SMS'
    const wait = Math.max(0, Math.ceil((step.resendAt - now) / 1000))

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
    }, [])

    const next = (answer, text) => {
        setStep({ ...answer, resendAt: later(answer.resendIn) })
        setCode('')
        setOver(false)
        setNote(text)
    }
    const run = async (work) => {
        if (busy) return
        setBusy(true)
        setProblem('')
        try {
            await work()
        } catch (error) {
            const reason = error.data?.reason
            if (['registration_ended', 'account_exists'].includes(reason)) return onBack(error.message)
            if (['too_many_tries', 'code_expired'].includes(reason)) setOver(true)
            if (error.status) setCode('')
            setProblem(error.message)
        }
        setBusy(false)
    }
    const confirm = (event) => {
        event.preventDefault()
        if (code.length !== 6) return setProblem('Enter the 6 digits')
        run(async () => {
            const answer = await api('/api/account/register/verify', { method: 'POST', body: { registrationId: step.registrationId, code } })
            if (answer.token) return onDone(answer)
            next(answer, 'Your number is confirmed. Now your email address, because it was used before.')
        })
    }
    const resend = () => run(async () => next(await api('/api/account/register/resend', { method: 'POST', body: { registrationId: step.registrationId } }), 'We sent a new code. The older one does not work any more.'))

    return (
        <AuthShell heading={bySms ? 'Check your phone' : 'Check your email'} subtitle={`Enter the 6 digits we sent to ${bySms ? step.phone : step.email}.`}>
            <form onSubmit={confirm} className="space-y-5">
                {note && <p role="status" className="text-sm text-green-700">{note}</p>}
                <Problem>{problem}</Problem>
                <OtpInput value={code} onChange={(value) => { setCode(value); setProblem('') }} disabled={busy || over} />
                <button disabled={busy || over} className={submit}>{busy ? 'One moment...' : 'Confirm'}</button>
            </form>
            <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-6 text-sm">
                <button type="button" disabled={busy || wait > 0} onClick={resend} className={`${link} disabled:opacity-60`}>{wait ? `New code in ${wait} s` : 'Send a new code'}</button>
                <button type="button" disabled={busy} onClick={() => onBack('')} className={link}>{bySms ? 'Use another number' : 'Use another email'}</button>
            </div>
        </AuthShell>
    )
}

export default RegistrationCode
