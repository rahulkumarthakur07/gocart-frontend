'use client'
import { useEffect, useRef, useState } from "react"
import { QRCodeSVG } from "qrcode.react"
import { ClockIcon } from "lucide-react"
import ProviderLogo from "@/components/providers/logos"
import { api } from "@/lib/api"
import { followPayment, methodName, takeQr } from "@/lib/payments"

const time = (ms) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

// For an order that waits for its payment: asks the API whether it has arrived, and lets the
// shopper try again or choose another way. onChange gets the purchase the API answers with.
const PayPanel = ({ order, request, onChange }) => {
    const { payment, number } = order
    const [methods, setMethods] = useState([])
    const [qr, setQr] = useState(() => takeQr(number))
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [now, setNow] = useState(() => Date.now())
    const asking = useRef(false)
    const latest = useRef({ request, onChange })
    latest.current = { request, onChange }
    const left = new Date(payment.payBy) - now

    const check = async () => {
        if (asking.current) return
        asking.current = true
        try {
            latest.current.onChange(await latest.current.request('/payment', { method: 'POST' }))
        } catch {
            // Asked again in a moment.
        }
        asking.current = false
    }
    useEffect(() => {
        check()
        const timer = setInterval(() => document.visibilityState === 'visible' && check(), qr ? 4000 : 10_000)
        return () => clearInterval(timer)
    }, [Boolean(qr)])
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000)
        api(`/api/payments/methods?stores=${order.orders.filter(({ status }) => status === 'AWAITING_PAYMENT').map(({ store }) => store.id)}`)
            .then((data) => setMethods(data.methods.filter(({ method }) => method !== 'COD'))).catch(() => {})
        return () => clearInterval(timer)
    }, [])

    const pay = async (method) => {
        setBusy(true)
        setError('')
        try {
            const started = await request('/pay', { method: 'POST', body: { method } })
            if (followPayment(started)) return
            setQr(started.action.text)
        } catch (failed) {
            setError(failed.status ? failed.message : 'No connection. Check your internet and try again.')
        }
        setBusy(false)
    }

    return (
        <section aria-label="Payment" className="mt-8 rounded-xl border border-amber-300 bg-amber-50 p-5 text-slate-700 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-800">{payment.status === 'FAILED' ? 'The payment did not go through' : 'Waiting for your payment'}</h2>
                {left > 0 && <p className="inline-flex items-center gap-1.5 tabular-nums"><ClockIcon size={16} /> {time(left)} left</p>}
            </div>
            <p className="mt-1">{left > 0 ? 'We keep your items until the time is over. The stores get your order once it is paid.' : 'The time to pay is over. If you have paid, wait a moment: we are asking the provider. Otherwise the order is cancelled.'}</p>
            {payment.sandbox && <p className="mt-2 font-medium text-amber-800">Test mode: do not pay with real money.</p>}

            {qr && left > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-6">
                    <div className="rounded-xl bg-white p-4"><QRCodeSVG value={qr} size={216} marginSize={2} title="QR code to pay with Fonepay" /></div>
                    <div className="min-w-0 flex-1 basis-56">
                        <p className="font-medium text-slate-800">Scan it with your mobile banking app</p>
                        <p className="mt-1">Any app that takes Fonepay works. On this phone, save a screenshot and open it in your app.</p>
                        <p role="status" className="mt-3">This page changes by itself when the payment arrives.</p>
                    </div>
                </div>
            )}
            {left > 0 && methods.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                    {methods.map((item) => (
                        <button key={item.method} type="button" disabled={busy} onClick={() => pay(item.method)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium text-slate-800 hover:border-slate-500 disabled:opacity-60">
                            <ProviderLogo id={item.key} size={24} /> {qr && item.method === 'FONEPAY' ? 'New QR code' : `Pay with ${item.name}`}
                        </button>
                    ))}
                </div>
            )}
            {error && <p role="alert" className="mt-3 text-red-600">{error}</p>}
            {!qr && payment.status === 'PENDING' && <p role="status" className="mt-3 text-xs">If you have just paid with {methodName(payment.method)}, wait a moment. We are checking it.</p>}
        </section>
    )
}

export default PayPanel
