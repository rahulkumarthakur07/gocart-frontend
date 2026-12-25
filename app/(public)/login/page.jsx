'use client'
import AuthShell, { Problem, field, label, link, submit } from '@/components/auth/AuthShell'
import FieldError, { errorProps } from '@/components/FieldError'
import Link from '@/components/Link'
import PasswordInput from '@/components/PasswordInput'
import Required from '@/components/Required'
import { askAccount } from '@/lib/account'
import { api } from '@/lib/api'
import { nextQuery, redirectAfterAuth, saveSession } from '@/lib/auth-client'
import { useNavigate } from '@/lib/navigation'
import { EMAIL, useValidation } from '@/lib/validation'
import { useState } from 'react'
import toast from 'react-hot-toast'

// For everybody: sellers, staff, shoppers and admins. Where they go next depends on who they are.
export default function LoginPage() {
    const navigate = useNavigate()
    const [values, setValues] = useState({ email: '', password: '' })
    const [busy, setBusy] = useState(false)
    const [problem, setProblem] = useState('')
    const { errors, form, check } = useValidation()

    const onChange = (e) => { setValues({ ...values, [e.target.name]: e.target.value }); setProblem('') }

    const onSubmit = async (e) => {
        e.preventDefault()
        if (busy || !check(e.currentTarget)) return
        setBusy(true)
        setProblem('')
        try {
            const data = await api('/api/auth/login', { method: 'POST', body: values })
            saveSession(data)
            toast.success('Welcome back')
            redirectAfterAuth(data.user, navigate)
        } catch (error) {
            if (error.data?.needsVerification) {
                if (error.data.devOtp) toast.success(`Dev OTP: ${error.data.devOtp}`)
                navigate(`/verify-otp?email=${encodeURIComponent(values.email)}&purpose=VERIFY_EMAIL${nextQuery()}`)
                return
            }
            setProblem(error.status ? error.message : 'No connection. Check your internet and try again.')
            setBusy(false)
        }
    }

    const createAccount = async () => {
        const result = await askAccount({ mode: 'register', values: { email: values.email } })
        if (result) redirectAfterAuth(result.user, navigate)
    }

    return (
        <AuthShell heading="Sign in" subtitle="Welcome back. Use the email address of your Yetiwize account.">
            <form {...form} onSubmit={onSubmit} className="space-y-5">
                <Problem>{problem}</Problem>
                <div>
                    <label htmlFor="login-email" className={label}>Email<Required /></label>
                    <input id="login-email" name="email" value={values.email} onChange={onChange} type="email" pattern={EMAIL} maxLength={254} autoComplete="email" placeholder="name@example.com" className={field} required {...errorProps(errors, 'email')} />
                    <FieldError errors={errors} name="email" />
                </div>
                <div>
                    <label htmlFor="login-password" className={label}>Password<Required /></label>
                    <PasswordInput id="login-password" name="password" value={values.password} onChange={onChange} autoComplete="current-password" className={field} required {...errorProps(errors, 'password')} />
                    <FieldError errors={errors} name="password" />
                    <Link href="/forgot-password" className={`${link} mt-2 inline-block text-sm`}>Forgot password?</Link>
                </div>
                <button disabled={busy} className={submit}>{busy ? 'Signing in...' : 'Sign in'}</button>
            </form>

            <div className="mt-8 space-y-2 border-t border-slate-200 pt-6 text-sm text-slate-600">
                <p>New to Yetiwize? <button type="button" onClick={createAccount} className={link}>Create an account</button></p>
                <p>Want to sell? <Link href="/register?next=/create-store" className={link}>Open your store</Link></p>
            </div>
        </AuthShell>
    )
}
