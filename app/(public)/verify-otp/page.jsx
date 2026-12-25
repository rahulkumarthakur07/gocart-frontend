'use client'
import AuthShell, { Problem, link, submit } from '@/components/auth/AuthShell'
import OtpInput from '@/components/auth/OtpInput'
import { api } from '@/lib/api'
import { redirectAfterAuth, saveSession } from '@/lib/auth-client'
import Link from '@/components/Link'
import { useNavigate } from '@/lib/navigation'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import toast from 'react-hot-toast'

function VerifyOtpContent() {
    const navigate = useNavigate()
    const searchParams = useSearchParams()
    const email = searchParams.get('email') || ''
    const purpose = searchParams.get('purpose') || 'VERIFY_EMAIL'
    const [otp, setOtp] = useState('')
    const [busy, setBusy] = useState(false)
    const [problem, setProblem] = useState('')
    const isReset = purpose === 'RESET_PASSWORD'

    const onSubmit = async (e) => {
        e.preventDefault()
        if (busy) return
        setProblem('')
        if (otp.length !== 6) {
            setProblem('Enter the 6 digits from the email')
            return
        }
        setBusy(true)
        try {
            const data = await api('/api/auth/verify-otp', {
                method: 'POST',
                body: { email, otp, purpose },
            })
            if (purpose === 'RESET_PASSWORD') {
                sessionStorage.setItem('gocart_reset_token', data.resetToken)
                toast.success('Email confirmed')
                navigate(`/reset-password?email=${encodeURIComponent(email)}`)
                return
            }
            saveSession(data)
            toast.success('Email verified')
            redirectAfterAuth(data.user, navigate)
        } catch (error) {
            setProblem(error.message)
            setOtp('')
            setBusy(false)
        }
    }

    const resend = async () => {
        try {
            const data = await api('/api/auth/resend-otp', {
                method: 'POST',
                body: { email, purpose },
            })
            if (data.devOtp) toast.success(`Dev OTP: ${data.devOtp}`)
            toast.success('We sent a new code')
        } catch (error) {
            toast.error(error.message)
        }
    }

    return (
        <AuthShell
            heading={"Check your email"}
            subtitle={email ? `Enter the 6 digits we sent to ${email}.` : 'Enter the 6 digits we sent you.'}
        >
            <form onSubmit={onSubmit} className="space-y-5">
                <Problem>{problem}</Problem>
                <OtpInput value={otp} onChange={(value) => { setOtp(value); setProblem('') }} disabled={busy} />
                <button disabled={busy} className={submit}>{busy ? 'One moment...' : isReset ? 'Continue' : 'Confirm email'}</button>
            </form>

            <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-6 text-sm">
                <button type="button" onClick={() => toast.promise(resend(), { loading: 'Sending...' })} className={link}>
                    Send a new code
                </button>
                <Link href="/login" className={link}>Back to sign in</Link>
            </div>
        </AuthShell>
    )
}

export default function VerifyOtpPage() {
    return (
        <Suspense fallback={<div className="min-h-[70vh]" />}>
            <VerifyOtpContent />
        </Suspense>
    )
}
