'use client'
import { useEffect, useRef, useState } from "react"
import { XIcon } from "lucide-react"
import OtpInput from "@/components/auth/OtpInput"
import PhoneInput from "@/components/PhoneInput"
import FieldError, { errorProps } from "@/components/FieldError"
import PasswordInput from "@/components/PasswordInput"
import Required from "@/components/Required"
import { api } from "@/lib/api"
import { saveSession } from "@/lib/auth-client"
import { thumbUrl } from "@/lib/images"
import { EMAIL, MIN_PASSWORD, useValidation } from "@/lib/validation"
import AddressFields, { EMPTY_ADDRESS } from "./AddressFields"
import "./account.css"

const post = (path, body) => api(path, { method: 'POST', body })
const said = (error) => error.status ? error.message : 'No connection. Check your internet and try again.'

const Wordmark = () => <b>yetiwize.</b>

// Making an account, signing in and a new password, without leaving the page: what somebody was
// doing is still there afterwards. The same for every store. `look` is that of the store.
// onDone gets { user, created }, or null when it is closed.
const AccountDialog = ({ mode = 'register', values = {}, look, onDone }) => {
    const dialog = useRef(null)
    // register, login, forgot, password, or code: `code` below says what it is for.
    const [step, setStep] = useState(mode)
    const [form, setForm] = useState({
        name: values.name || '', email: values.email || '', phone: values.phone || '', whatsapp: false, password: '', address: { ...EMPTY_ADDRESS, ...values.address },
    })
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [note, setNote] = useState('')
    // { id, phone, purpose, resendAt, over }: id for a new account, with the phone when the code went
    // there, else a purpose of /api/auth.
    const [code, setCode] = useState(null)
    const [digits, setDigits] = useState('')
    const [resetToken, setResetToken] = useState('')
    const { errors, setErrors, form: formProps, check: isFilled } = useValidation()
    const [now, setNow] = useState(() => Date.now())

    useEffect(() => {
        const box = dialog.current
        box.showModal()
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => {
            clearInterval(timer)
            box.close()
        }
    }, [])
    useEffect(() => {
        dialog.current.scrollTop = 0
        // The first field that is still empty.
        const fields = [...dialog.current.querySelectorAll('.account-form input:not([type=checkbox])')]
        ;(fields.find((field) => !field.value) || fields[0])?.focus()
    }, [step])

    const set = (event) => { setForm({ ...form, [event.target.name]: event.target.value }); setError('') }
    const go = (next, text = '') => { setStep(next); setError(''); setNote(text); setDigits(''); setErrors({}) }
    const signIn = (data, created = false) => {
        saveSession(data)
        onDone({ user: data.user, created })
    }
    const minute = () => Date.now() + 60_000

    // Runs one request at a time.
    const run = (work) => async (event) => {
        event?.preventDefault()
        if (busy || (event?.type === 'submit' && !isFilled(event.currentTarget))) return
        setBusy(true)
        setError('')
        try {
            await work()
        } catch (failed) {
            setError(said(failed))
        }
        setBusy(false)
    }

    const askFor = ({ registrationId, channel, phone, resendIn }, text) => {
        setCode({ id: registrationId, phone: channel === 'SMS' ? phone : null, resendAt: Date.now() + resendIn * 1000 })
        go('code', text)
    }

    const register = run(async () => {
        const { name, email, phone, whatsapp, password, address } = form
        try {
            askFor(await post('/api/account/register', { name, email, phone, whatsapp, password, address }))
        } catch (failed) {
            if (failed.data?.reason !== 'account_exists') throw failed
            setForm({ ...form, password: '' })
            go('login', failed.message)
        }
    })
    const login = run(async () => {
        try {
            signIn(await post('/api/auth/login', { email: form.email, password: form.password }))
        } catch (failed) {
            if (!failed.data?.needsVerification) throw failed
            setCode({ purpose: 'VERIFY_EMAIL', resendAt: minute() })
            go('code')
        }
    })
    const forgot = run(async () => {
        await post('/api/auth/forgot-password', { email: form.email })
        setCode({ purpose: 'RESET_PASSWORD', resendAt: minute() })
        setForm({ ...form, password: '' })
        go('code')
    })
    const check = run(async () => {
        if (digits.length < 6) throw Object.assign(new Error('Enter the 6 digits'), { status: 400 })
        try {
            if (code.id) {
                const answer = await post('/api/account/register/verify', { registrationId: code.id, code: digits })
                return answer.token ? signIn(answer, true) : askFor(answer, 'Your number is confirmed. Now your email address, because you ordered with it before.')
            }
            const data = await post('/api/auth/verify-otp', { email: form.email, otp: digits, purpose: code.purpose })
            if (code.purpose === 'VERIFY_EMAIL') return signIn(data)
            setResetToken(data.resetToken)
            go('password')
        } catch (failed) {
            const reason = failed.data?.reason
            if (reason === 'registration_ended') { go('register'); setError(failed.message); return }
            if (reason === 'account_exists') return go('login', failed.message)
            if (failed.status) setDigits('')
            if (reason === 'too_many_tries' || reason === 'code_expired') setCode({ ...code, over: true })
            throw failed
        }
    })
    const resend = run(async () => {
        if (code.id) await post('/api/account/register/resend', { registrationId: code.id })
        else await post('/api/auth/resend-otp', { email: form.email, purpose: code.purpose })
        setCode({ ...code, resendAt: minute(), over: false })
        setDigits('')
        setNote('We sent a new code. The older one does not work any more.')
    })
    const reset = run(async () => signIn(await post('/api/auth/reset-password', { resetToken, password: form.password })))

    const titles = { register: 'Create your account', login: 'Sign in', forgot: 'Forgot your password?', code: code?.phone ? 'Check your phone' : 'Check your email', password: 'Choose a new password' }
    const submits = { register, login, forgot, code: check, password: reset }
    const buttons = { register: 'Create account', login: 'Sign in', forgot: 'Send me a code', code: 'Confirm', password: 'Save and sign in' }
    const email = <label><span>Email<Required /></span><input type="email" name="email" value={form.email} onChange={set} autoComplete="email" maxLength={254} pattern={EMAIL} placeholder="name@example.com" className="account-field" required {...errorProps(errors, 'email')} /><FieldError errors={errors} name="email" /></label>
    const password = (isNew, text = 'Password') => (
        <div>
            <label className="account-label" htmlFor="account-password">{text}<Required /></label>
            <PasswordInput id="account-password" name="password" value={form.password} onChange={set} autoComplete={isNew ? 'new-password' : 'current-password'} minLength={isNew ? MIN_PASSWORD : undefined} className="account-field" required {...errorProps(errors, 'password')} />
            <FieldError errors={errors} name="password" />
            {isNew && !errors.password && <p className="account-hint">At least {MIN_PASSWORD} characters</p>}
            {!isNew && <button type="button" className="account-link" style={{ marginTop: '0.5rem', fontSize: '0.875rem' }} disabled={busy} onClick={() => go('forgot')}>Forgot password?</button>}
        </div>
    )
    const wait = code && Math.max(0, Math.ceil((code.resendAt - now) / 1000))

    return (
        <dialog ref={dialog} className="account" style={look.style} aria-labelledby="account-title" onCancel={(event) => { event.preventDefault(); if (!busy) onDone(null) }}>
            <div className="account-head">
                {look.store?.logo && <img src={thumbUrl(look.store.logo)} alt="" />}
                <span>{look.store ? look.store.name : <Wordmark />}</span>
                <button type="button" aria-label="Close" disabled={busy} onClick={() => onDone(null)}><XIcon size={20} /></button>
            </div>
            <div className="account-body">
                <h2 id="account-title">{titles[step]}</h2>
                <p className="account-lead">
                    {step === 'register' && 'One account for every store on Yetiwize.'}
                    {step === 'login' && 'Use your Yetiwize account. It works in every store.'}
                    {step === 'forgot' && 'We send a code to your email. With it you choose a new one.'}
                    {step === 'code' && <>Enter the 6 digits we sent {code.phone && 'by SMS '}to <b>{code.phone || form.email}</b>. They work for 10 minutes.</>}
                    {step === 'password' && form.email}
                </p>

                <form {...formProps} onSubmit={submits[step]} className="account-form">
                    {note && <p role="status" className="account-note">{note}</p>}

                    {step === 'register' && (
                        <>
                            <label><span>Full name<Required /></span><input name="name" value={form.name} onChange={set} autoComplete="name" maxLength={80} className="account-field" required {...errorProps(errors, 'name')} /><FieldError errors={errors} name="name" /></label>
                            {email}
                            <div>
                                <label className="account-label" htmlFor="account-phone">Mobile number<Required /></label>
                                <PhoneInput mobile id="account-phone" name="phone" value={form.phone} onChange={(phone) => { setForm({ ...form, phone }); setError('') }} placeholder="98XXXXXXXX" className="account-field account-phone" required {...errorProps(errors, 'phone')} />
                                <FieldError errors={errors} name="phone" />
                                <label className="account-toggle" style={{ marginTop: '0.625rem' }}>
                                    <input type="checkbox" role="switch" checked={form.whatsapp} onChange={(event) => setForm({ ...form, whatsapp: event.target.checked })} />
                                    <span>This number has WhatsApp.</span>
                                </label>
                            </div>
                            <AddressFields value={form.address} onChange={(address) => { setForm({ ...form, address }); setError('') }} className="account-field" pair="account-pair" errors={errors} />
                            {password(true)}
                        </>
                    )}
                    {step === 'login' && <>{email}{password(false)}</>}
                    {step === 'forgot' && email}
                    {step === 'password' && password(true, 'New password')}
                    {step === 'code' && <div className="account-code"><OtpInput value={digits} onChange={(value) => { setDigits(value); setError('') }} disabled={busy || code.over} /></div>}

                    <p role="alert" className="account-error empty:hidden">{error}</p>
                    <button className="account-submit" disabled={busy || (step === 'code' && code.over)}>{busy ? 'One moment...' : buttons[step]}</button>
                </form>

                <div className="account-row" style={{ marginTop: '1rem' }}>
                    {step === 'register' && <p>Have an account? <button type="button" className="account-link" disabled={busy} onClick={() => go('login')}>Sign in</button></p>}
                    {step === 'login' && (
                        <p>New here? <button type="button" className="account-link" disabled={busy} onClick={() => go('register')}>Create an account</button></p>
                    )}
                    {step === 'code' && (
                        <>
                            <button type="button" className="account-link" disabled={busy || wait > 0} onClick={resend}>{wait ? `New code in ${wait} s` : 'Send a new code'}</button>
                            <button type="button" className="account-link" disabled={busy} onClick={() => go(code.id ? 'register' : code.purpose === 'VERIFY_EMAIL' ? 'login' : 'forgot')}>{code.phone ? 'Use another number' : 'Use another email'}</button>
                        </>
                    )}
                    {(step === 'forgot' || step === 'password') && <button type="button" className="account-link" disabled={busy} onClick={() => go('login')}>Back to sign in</button>}
                </div>
            </div>
            <p className="account-foot">
                {step === 'register' && <>By creating an account you agree to the <a href="/terms" target="_blank" className="underline">terms</a> and the <a href="/privacy" target="_blank" className="underline">privacy policy</a>. </>}
                Your account is with <Wordmark />
            </p>
        </dialog>
    )
}

export default AccountDialog
