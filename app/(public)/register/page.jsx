'use client'
import AuthShell, { Problem, field, label, link, submit } from '@/components/auth/AuthShell'
import FieldError, { errorProps } from '@/components/FieldError'
import { api } from '@/lib/api'
import { nextQuery, redirectAfterAuth, saveSession } from '@/lib/auth-client'
import Link from '@/components/Link'
import PhoneInput from '@/components/PhoneInput'
import RegistrationCode from '@/components/auth/RegistrationCode'
import PasswordInput from '@/components/PasswordInput'
import { useNavigate } from '@/lib/navigation'
import { EMAIL, MIN_PASSWORD, useValidation } from '@/lib/validation'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Required from '@/components/Required'

export default function RegisterPage() {
    const navigate = useNavigate()
    const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
    // Whether new accounts are confirmed by SMS. The API decides: this only shows the field.
    const [bySms, setBySms] = useState(false)
    const [started, setStarted] = useState(null)
    useEffect(() => { api('/api/account/registration').then(({ method }) => setBySms(method === 'SMS')).catch(() => {}) }, [])

    const [busy, setBusy] = useState(false)
    const [problem, setProblem] = useState('')
    const { errors, form: formProps, check } = useValidation()

    const onChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setProblem('') }

    const onSubmit = async (e) => {
        e.preventDefault()
        if (busy || !check(e.currentTarget)) return
        setBusy(true)
        setProblem('')
        try {
            const data = await api('/api/auth/register', {
                method: 'POST',
                body: { name: form.name, email: form.email, password: form.password, ...(bySms && { phone: form.phone }) },
            })
            if (data.registrationId) {
                setBusy(false)
                return setStarted(data)
            }
            if (data.devOtp) toast.success(`Dev OTP: ${data.devOtp}`)
            toast.success('Check your email for the OTP')
            navigate(`/verify-otp?email=${encodeURIComponent(data.email)}&purpose=VERIFY_EMAIL${nextQuery()}`)
        } catch (error) {
            if (error.data?.reason === 'invalid_phone') setBySms(true)
            setProblem(error.message)
            setBusy(false)
        }
    }

    if (started) return (
        <RegistrationCode
            started={started}
            onBack={(text) => { setStarted(null); setProblem(text) }}
            onDone={(session) => { saveSession(session); toast.success('Account created'); redirectAfterAuth(session.user, navigate) }}
        />
    )

    return (
        <AuthShell
            heading={"Create your account"}
            subtitle="For your own store, and for shopping in all others."
        >
            <form {...formProps} onSubmit={onSubmit} className="space-y-5">
                <Problem>{problem}</Problem>
                <div>
                    <label htmlFor="account-name" className={label}>Full name<Required /></label>
                    <input id="account-name" name="name" value={form.name} onChange={onChange} maxLength={80} autoComplete="name" className={field} required {...errorProps(errors, 'name')} />
                    <FieldError errors={errors} name="name" />
                </div>
                <div>
                    <label htmlFor="account-email" className={label}>Email<Required /></label>
                    <input id="account-email" name="email" value={form.email} onChange={onChange} type="email" pattern={EMAIL} maxLength={254} autoComplete="email" placeholder="name@example.com" className={field} required {...errorProps(errors, 'email')} />
                    <FieldError errors={errors} name="email" />
                </div>
                {bySms && (
                    <div>
                        <label htmlFor="account-phone" className={label}>Mobile number<Required /></label>
                        <PhoneInput mobile id="account-phone" name="phone" value={form.phone} onChange={(phone) => { setForm({ ...form, phone }); setProblem('') }} placeholder="98XXXXXXXX" className={field} required {...errorProps(errors, 'phone')} />
                        {errors.phone ? <FieldError errors={errors} name="phone" /> : <small className="mt-1.5 block text-xs text-slate-500">We send a code to it by SMS.</small>}
                    </div>
                )}
                <div>
                    <label htmlFor="new-password" className={label}>Password<Required /></label>
                    <PasswordInput id="new-password" name="password" value={form.password} onChange={onChange} autoComplete="new-password" minLength={MIN_PASSWORD} className={field} required {...errorProps(errors, 'password')} />
                    {errors.password ? <FieldError errors={errors} name="password" /> : <small className="mt-1.5 block text-xs text-slate-500">At least {MIN_PASSWORD} characters</small>}
                </div>
                <div>
                    <label htmlFor="repeat-password" className={label}>Password again<Required /></label>
                    <PasswordInput id="repeat-password" name="confirm" value={form.confirm} onChange={onChange} autoComplete="new-password" problem={form.confirm && form.confirm !== form.password ? 'The passwords are not the same' : ''} className={field} required {...errorProps(errors, 'confirm')} />
                    <FieldError errors={errors} name="confirm" />
                </div>
                <button disabled={busy} className={submit}>{busy ? 'One moment...' : 'Create account'}</button>
                <p className="text-xs text-slate-500">By creating an account you agree to the <Link href="/terms" className="underline">terms</Link> and the <Link href="/privacy" className="underline">privacy policy</Link>.</p>
            </form>

            <p className="mt-8 border-t border-slate-200 pt-6 text-sm text-slate-600">
                Already have an account?{' '}
                <Link href="/login" className={link}>Sign in</Link>
            </p>
        </AuthShell>
    )
}
