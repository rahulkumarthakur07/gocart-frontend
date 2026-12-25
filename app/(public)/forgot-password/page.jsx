'use client'
import AuthShell, { Problem, field, label, link, submit } from '@/components/auth/AuthShell'
import FieldError, { errorProps } from '@/components/FieldError'
import { api } from '@/lib/api'
import Link from '@/components/Link'
import { useNavigate } from '@/lib/navigation'
import { EMAIL, useValidation } from '@/lib/validation'
import { useState } from 'react'
import toast from 'react-hot-toast'
import Required from '@/components/Required'

export default function ForgotPasswordPage() {
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [busy, setBusy] = useState(false)
    const [problem, setProblem] = useState('')
    const { errors, form: formProps, check } = useValidation()

    const onSubmit = async (e) => {
        e.preventDefault()
        if (busy || !check(e.currentTarget)) return
        setBusy(true)
        setProblem('')
        try {
            const data = await api('/api/auth/forgot-password', {
                method: 'POST',
                body: { email },
            })
            if (data.devOtp) toast.success(`Dev OTP: ${data.devOtp}`)
            toast.success('If there is an account with that email, we sent it a code')
            navigate(`/verify-otp?email=${encodeURIComponent(email)}&purpose=RESET_PASSWORD`)
        } catch (error) {
            setProblem(error.message)
            setBusy(false)
        }
    }

    return (
        <AuthShell
            heading={"Forgot your password?"}
            subtitle="We send a code to your email. With it you choose a new password."
        >
            <form {...formProps} onSubmit={onSubmit} className="space-y-5">
                <Problem>{problem}</Problem>
                <div>
                    <label htmlFor="account-email" className={label}>Email<Required /></label>
                    <input id="account-email" name="email" value={email} onChange={(e) => { setEmail(e.target.value); setProblem('') }} type="email" pattern={EMAIL} maxLength={254} autoComplete="email" placeholder="name@example.com" className={field} required {...errorProps(errors, 'email')} />
                    <FieldError errors={errors} name="email" />
                </div>
                <button disabled={busy} className={submit}>{busy ? 'One moment...' : 'Send me a code'}</button>
            </form>

            <p className="mt-8 border-t border-slate-200 pt-6 text-sm text-slate-600">
                Remembered it?{' '}
                <Link href="/login" className={link}>Back to sign in</Link>
            </p>
        </AuthShell>
    )
}
