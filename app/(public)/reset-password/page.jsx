'use client'
import AuthShell, { Problem, field, label, link, submit } from '@/components/auth/AuthShell'
import FieldError, { errorProps } from '@/components/FieldError'
import { api } from '@/lib/api'
import { redirectAfterAuth, saveSession } from '@/lib/auth-client'
import Link from '@/components/Link'
import PasswordInput from '@/components/PasswordInput'
import { useNavigate } from '@/lib/navigation'
import { MIN_PASSWORD, useValidation } from '@/lib/validation'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import toast from 'react-hot-toast'
import Required from '@/components/Required'

function ResetPasswordContent() {
    const navigate = useNavigate()
    const searchParams = useSearchParams()
    const email = searchParams.get('email') || ''
    const [form, setForm] = useState({ password: '', confirm: '' })

    const [busy, setBusy] = useState(false)
    const [problem, setProblem] = useState('')
    const { errors, form: formProps, check } = useValidation()

    const onChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setProblem('') }

    const onSubmit = async (e) => {
        e.preventDefault()
        if (busy || !check(e.currentTarget)) return
        setBusy(true)
        setProblem('')
        const resetToken = sessionStorage.getItem('gocart_reset_token')
        if (!resetToken) {
            toast.error('Verify the OTP first')
            navigate('/forgot-password')
            return
        }
        try {
            const data = await api('/api/auth/reset-password', {
                method: 'POST',
                body: { resetToken, password: form.password },
            })
            sessionStorage.removeItem('gocart_reset_token')
            saveSession(data)
            toast.success('Password updated')
            redirectAfterAuth(data.user, navigate)
        } catch (error) {
            setProblem(error.message)
            setBusy(false)
        }
    }

    return (
        <AuthShell
            heading={"Choose a new password"}
            subtitle={email ? `For ${email}. You are signed in right after.` : 'For your Yetiwize account. You are signed in right after.'}
        >
            <form {...formProps} onSubmit={onSubmit} className="space-y-5">
                <Problem>{problem}</Problem>
                <div>
                    <label htmlFor="new-password" className={label}>New password<Required /></label>
                    <PasswordInput id="new-password" name="password" value={form.password} onChange={onChange} autoComplete="new-password" minLength={MIN_PASSWORD} className={field} required {...errorProps(errors, 'password')} />
                    {errors.password ? <FieldError errors={errors} name="password" /> : <small className="mt-1.5 block text-xs text-slate-500">At least {MIN_PASSWORD} characters</small>}
                </div>
                <div>
                    <label htmlFor="repeat-password" className={label}>New password again<Required /></label>
                    <PasswordInput id="repeat-password" name="confirm" value={form.confirm} onChange={onChange} autoComplete="new-password" problem={form.confirm && form.confirm !== form.password ? 'The passwords are not the same' : ''} className={field} required {...errorProps(errors, 'confirm')} />
                    <FieldError errors={errors} name="confirm" />
                </div>
                <button disabled={busy} className={submit}>{busy ? 'One moment...' : 'Save and sign in'}</button>
            </form>

            <p className="mt-8 border-t border-slate-200 pt-6 text-sm text-slate-600">
                <Link href="/login" className={link}>Back to sign in</Link>
            </p>
        </AuthShell>
    )
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={<div className="min-h-[70vh]" />}>
            <ResetPasswordContent />
        </Suspense>
    )
}
