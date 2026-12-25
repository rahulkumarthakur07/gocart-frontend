'use client'
import { useEffect, useRef, useState } from "react"
import { ArrowLeftIcon, CheckCircle2Icon } from "lucide-react"
import { useSearchParams } from "next/navigation"
import toast from "react-hot-toast"
import { useDispatch, useSelector } from "react-redux"
import { MultiStoreNote, StoreHead, StoreSums } from "@/components/CartStore"
import FieldError, { errorProps } from "@/components/FieldError"
import PhoneInput from "@/components/PhoneInput"
import AddressFields, { EMPTY_ADDRESS } from "@/components/account/AddressFields"
import CheckoutCode, { sendCode } from "@/components/CheckoutCode"
import Link from "@/components/Link"
import Loading from "@/components/Loading"
import OrderSummary, { marketplace } from "@/components/OrderSummary"
import ProductImage from "@/components/ProductImage"
import ProviderLogo from "@/components/providers/logos"
import Required from "@/components/Required"
import { api } from "@/lib/api"
import { askAccount, useUser } from "@/lib/account"
import { byStore, issueText, useCartQuote } from "@/lib/cart-quote"
import { cartPathOf, checkoutError, savedCheckout, saveCheckout, storeSlugOf } from "@/lib/checkout"
import { clearCart } from "@/lib/features/cart/cartSlice"
import { productsChanged } from "@/lib/features/product/productSlice"
import { awaitPurchase, trackCartStep } from "@/lib/ga"
import { formatMoney } from "@/lib/money"
import { rememberOrder } from "@/lib/my-orders"
import { useNavigate } from "@/lib/navigation"
import { optionText } from "@/lib/options"
import { nepaliMobile } from "@/lib/phone"
import { followPayment, keepQr, methodTexts } from "@/lib/payments"
import { EMAIL, useValidation } from "@/lib/validation"
import { forgetLinks, linksFor } from "@/lib/share-links"

const field = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none focus:border-green-500 aria-invalid:border-red-500 disabled:bg-slate-50"

const Section = ({ title, text, children }) => (
    <section className="rounded-xl border border-slate-200 p-5 sm:p-6">
        <h2 className="text-lg font-medium text-slate-700">{title}</h2>
        {text && <p className="mt-0.5 text-slate-400">{text}</p>}
        <div className="mt-4">{children}</div>
    </section>
)

// Who gets the order and where, for everybody: no account is needed. The phone number is
// confirmed with a code by SMS, once for all stores in the cart, and then the order is placed.
// What is typed stays in this tab until then, so a reload while waiting for the SMS loses nothing.
const Checkout = () => {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const cartPath = cartPathOf(useSearchParams().get('back'))
    const user = useUser()
    const { cartItems } = useSelector((state) => state.cart)
    // Only somebody who is signed in has saved addresses. The one of the profile is the first.
    const addresses = useSelector((state) => state.address.list)
    const { quote, failed, fetchQuote, applyCoupon, removeCoupon } = useCartQuote()

    const [name, setName] = useState('')
    const [place, setPlace] = useState(EMPTY_ADDRESS)
    // The id of a saved address, '' for the form, or null until the shopper chooses.
    const [pickedAddress, setPickedAddress] = useState(null)
    const [email, setEmail] = useState('')
    const [phone, setPhone] = useState('')
    const { errors, setErrors, form: formProps, check } = useValidation()
    const [placing, setPlacing] = useState(false)
    // The ways to pay for these stores, from the API. Cash on delivery is always one.
    const [methods, setMethods] = useState([])
    const [chosenMethod, setChosenMethod] = useState('COD')
    const method = methods.some((item) => item.method === chosenMethod) ? chosenMethod : 'COD'
    // Set at once, so a second click finds it before the button is drawn again.
    const busy = useRef(false)
    const done = useRef(false)
    // The number that gets or got a code. See lib/checkout.js.
    const [checkout, setCheckoutState] = useState(null)
    const [askingCode, setAskingCode] = useState(false)

    const setCheckout = (next) => { setCheckoutState(next); saveCheckout(next && { ...next, form: { name, place, pickedAddress, email } }) }
    const digits = nepaliMobile(phone)
    const isCurrent = Boolean(checkout && checkout.until > Date.now() && checkout.phone === digits)
    const isConfirmed = isCurrent && checkout.verified
    // Confirmed with this account before. Only says so: the API decides whether an SMS is needed.
    const [provenPhone, setProvenPhone] = useState(null)
    const knownNumber = Boolean(digits) && digits === provenPhone
    // One that is gone, for example after signing out, is not chosen any more.
    const addressId = pickedAddress === '' ? '' : (addresses.find(({ id }) => id === pickedAddress) ?? addresses[0])?.id ?? ''

    useEffect(() => {
        const saved = savedCheckout()
        if (!saved) return
        const { form } = saved
        setCheckoutState(saved)
        setPhone(`+977 ${saved.phone}`)
        setName(form.name)
        setPlace(form.place)
        setPickedAddress(form.pickedAddress)
        setEmail(form.email)
        // The page was reloaded while waiting for the SMS.
        if (!saved.verified && saved.until > Date.now()) setAskingCode(true)
    }, [])
    // What the account knows, where nothing is typed yet.
    useEffect(() => {
        if (!user) return
        setEmail((current) => current || user.email)
        setName((current) => current || user.name)
        api('/api/account').then((account) => {
            const known = nepaliMobile(account.phone)
            if (known) setPhone((current) => current || `+977 ${known}`)
            setProvenPhone(account.phoneVerified ? known : null)
        }).catch(() => {})
    }, [user])
    useEffect(() => { if (user === null) setProvenPhone(null) }, [user])
    useEffect(() => {
        const known = addresses[0] && nepaliMobile(addresses[0].phone)
        if (known) setPhone((current) => current || `+977 ${known}`)
    }, [addresses])

    const storeKey = quote?.stores.map(({ id }) => id).sort().join()
    useEffect(() => {
        if (!storeKey) return
        let current = true
        api(`/api/payments/methods?stores=${storeKey}`).then((data) => current && setMethods(data.methods)).catch(() => {})
        return () => { current = false }
    }, [storeKey])
    const started = useRef(false)
    useEffect(() => {
        if (!quote?.items.length || started.current) return
        started.current = true
        trackCartStep('begin_checkout', quote)
    }, [quote])

    const refuse = (what, message) => {
        setErrors({ [what]: message })
        document.getElementById(`checkout-${what}`)?.focus()
    }

    // Signing in is offered, never asked for. The page stays, and so does everything typed.
    const account = async (mode) => {
        const result = await askAccount({ mode, storeSlug: storeSlugOf(cartPath), values: { name, email, phone, address: place } })
        if (!result) return
        // The new account has the address from its form. With an older one, what was typed here counts.
        setPickedAddress(!result.created && place.street ? '' : null)
        toast.success(result.created ? 'Your account is ready. You can place your order now.' : 'You are signed in. You can place your order now.')
    }

    const order = () => ({ phone: digits, email, cart: cartItems, ...(addressId ? { addressId } : { address: { name, ...place } }) })
    const askCode = async (previousId) => {
        const sent = await sendCode(order(), previousId)
        setCheckout(sent)
        return sent
    }

    // The browser has checked the fields, and the API checks them before it sends an SMS. The
    // order waits until the number is confirmed, and is then placed with what the form says.
    const onSubmit = async (event) => {
        event.preventDefault()
        if (busy.current) return
        if (!quote.canCheckout) return toast.error('Some items are not available. Update your cart first.')
        if (!check(event.currentTarget)) return
        trackCartStep('add_shipping_info', quote)
        trackCartStep('add_payment_info', quote, { payment_type: method })
        if (isConfirmed) return placeOrder(checkout)
        // The code that was sent a moment ago still works.
        if (isCurrent) { setCheckout(checkout); return setAskingCode(true) }

        busy.current = true
        setPlacing(true)
        try {
            const sent = await askCode(checkout?.id)
            if (sent.verified) {
                busy.current = false
                return placeOrder(sent)
            }
            setAskingCode(true)
        } catch (error) {
            const reason = error.data?.reason
            if (['invalid_email', 'disposable_email'].includes(reason)) refuse('email', error.message)
            else if (['invalid_phone', 'wait', 'sms_failed'].includes(reason)) refuse('phone', error.message)
            else toast.error(checkoutError(error))
            if (reason === 'cart_changed') fetchQuote().catch(() => {})
        }
        busy.current = false
        setPlacing(false)
    }

    const placeOrder = async (confirmed) => {
        if (busy.current) return
        busy.current = true
        setPlacing(true)
        const storeIds = quote.stores.map(({ id }) => id)
        const pending = toast.loading('Placing your order...')
        try {
            const placed = await api('/api/orders', {
                method: 'POST',
                body: {
                    verificationId: confirmed.id,
                    ...order(),
                    phone: confirmed.phone,
                    paymentMethod: method,
                    couponCode: quote.coupon?.code,
                    expectedTotals: quote.stores.map(({ id, total, currency }) => ({ storeId: id, total, currency: currency.code })),
                    ...linksFor(storeIds),
                },
            })
            done.current = true
            rememberOrder(placed)
            awaitPurchase(placed.number)
            setCheckout(null)
            forgetLinks(storeIds)
            removeCoupon({ quiet: true })
            dispatch(clearCart())
            dispatch(productsChanged())
            // The order waits for its payment. Whatever goes wrong now, its page lets the shopper pay.
            if (placed.pay) {
                toast.dismiss(pending)
                if (placed.pay.error) toast.error(placed.pay.error)
                else if (followPayment(placed.pay)) return
                else keepQr(placed.number, placed.pay.action.text)
                return navigate(`/orders/${placed.number}`, { replace: true })
            }
            toast.success('Order placed', { id: pending })
            // The cart is empty now: "back" skips this page.
            navigate(`/orders/${placed.number}?placed=1`, { replace: true })
        } catch (error) {
            const reason = error.data?.reason
            toast.error(checkoutError(error), { id: pending })
            if (['invalid_email', 'disposable_email'].includes(reason)) refuse('email', error.message)
            if (reason === 'verify_phone' || reason === 'already_placed') setCheckout(null)
            // Stock or a price changed: show the shopper the current cart.
            fetchQuote().catch(() => {})
            busy.current = false
            setPlacing(false)
        }
    }

    if (done.current) return <Loading />
    if (failed) return <Message title="Could not load your cart" text="Check your internet connection and reload the page." />
    if (!quote) return <Loading />
    if (!quote.items.length) return <Message title="Your cart is empty" link={{ href: '/shop', label: 'Find something to buy' }} />

    const groups = byStore(quote)

    return (
        <div className="mx-6 text-sm text-slate-500">
            <div className="mx-auto mb-24 max-w-7xl">
                <Link href={cartPath} className="mt-8 inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800"><ArrowLeftIcon size={16} /> Back to cart</Link>
                <h1 className="mb-6 mt-3 text-2xl font-semibold text-slate-800">Checkout</h1>

                <div className="flex items-start gap-6 max-lg:flex-col">
                    <form id="checkout" {...formProps} onSubmit={onSubmit} className="w-full min-w-0 flex-1 space-y-6">
                        <Section title="Contact" text="You do not need an account.">
                            {user === null && (
                                <p className="mb-4 rounded-lg bg-slate-50 px-4 py-3">
                                    <button type="button" disabled={placing} onClick={() => account('login')} className="font-medium text-green-700 underline">Sign in</button> or <button type="button" disabled={placing} onClick={() => account('register')} className="font-medium text-green-700 underline">create an account</button> to use your saved details in every store.
                                </p>
                            )}
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="checkout-phone">Mobile number<Required /></label>
                                    <PhoneInput mobile nepalOnly id="checkout-phone" name="phone" value={phone} onChange={setPhone} disabled={placing} placeholder="98XXXXXXXX" className={`${field} h-11.5 p-0! focus-within:border-green-500`} required {...errorProps(errors, 'phone')} />
                                    <FieldError errors={errors} name="phone" />
                                    {!errors.phone && <p className={`mt-1.5 flex items-center gap-1.5 text-xs ${isConfirmed || knownNumber ? 'text-green-600' : 'text-slate-400'}`}>{isConfirmed || knownNumber ? <><CheckCircle2Icon size={14} /> Confirmed</> : 'We send an SMS with a code here to confirm your order.'}</p>}
                                </div>
                                <div>
                                    <label className="block">Email<Required />
                                        <input id="checkout-email" type="email" name="email" autoComplete="email" pattern={EMAIL} maxLength={254} value={email} disabled={placing} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className={field} required {...errorProps(errors, 'email')} />
                                    </label>
                                    <FieldError errors={errors} name="email" />
                                    {!errors.email && <p className="mt-1.5 text-xs text-slate-400">For your invoice and news about your order.</p>}
                                </div>
                            </div>
                        </Section>

                        <Section title="Delivery address">
                            {addresses.length > 0 && (
                                <label className="mb-4 block">Deliver to
                                    <select value={addressId} onChange={(e) => setPickedAddress(e.target.value)} disabled={placing} className={field}>
                                        {addresses.map((address) => <option key={address.id} value={address.id}>{[address.name, address.street, address.city, address.country].filter(Boolean).join(', ')}</option>)}
                                        <option value="">Another address</option>
                                    </select>
                                </label>
                            )}
                            {!addressId && (
                                <div className="space-y-4">
                                    <label className="block">Full name<Required />
                                        <input name="name" autoComplete="name" maxLength={80} value={name} disabled={placing} onChange={(e) => setName(e.target.value)} className={field} required {...errorProps(errors, 'name')} />
                                        <FieldError errors={errors} name="name" />
                                    </label>
                                    <AddressFields value={place} onChange={setPlace} disabled={placing} className={field} pair="grid gap-4 sm:grid-cols-2" errors={errors} />
                                </div>
                            )}
                        </Section>

                        <Section title="Payment">
                            <div role="radiogroup" aria-label="Payment" className="space-y-3">
                                {(methods.length ? methods : [{ method: 'COD', name: 'Cash on delivery', description: 'Pay when the order arrives.' }]).map((item) => (
                                    <label key={item.method} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 ${method === item.method ? 'border-green-600 bg-green-50/60' : 'border-slate-200'}`}>
                                        <input type="radio" name="payment" checked={method === item.method} disabled={placing} onChange={() => setChosenMethod(item.method)} className="accent-green-700" />
                                        <span className="min-w-0 flex-1">
                                            <span className="font-medium text-slate-700">{item.name}</span>{item.sandbox && <span className="ml-2 text-xs font-medium text-amber-600">Test mode</span>}
                                            <span className="block text-xs text-slate-500">{item.method === 'COD' && groups.length > 1 ? 'You pay each store when its delivery arrives.' : methodTexts[item.method] ?? item.description}</span>
                                        </span>
                                        {item.method !== 'COD' && <ProviderLogo id={item.key} size={32} />}
                                    </label>
                                ))}
                            </div>
                            {method !== 'COD' && <p className="mt-3 text-xs text-slate-500">{groups.length > 1 ? 'You pay for all stores at once. ' : ''}We place your order and take you to the payment. You have one hour to pay.</p>}
                        </Section>

                        <Section title="Your order">
                            <MultiStoreNote count={groups.length} className="mb-5 bg-green-50 text-green-800" />
                            <div className="space-y-6">
                                {groups.map(({ store, sums, items }) => (
                                    <section key={store.id} aria-label={store.name} className="text-slate-700 not-last:border-b not-last:border-slate-100 not-last:pb-6">
                                        <StoreHead store={store} />
                                        <ul className="my-4 space-y-3">
                                            {items.map((item) => (
                                                <li key={item.key} className="flex items-center gap-3">
                                                    <span className="flex size-14 shrink-0 items-center justify-center rounded-md bg-slate-100"><ProductImage src={item.variant?.image || item.images[0]} className="h-10 w-auto" width={40} height={40} /></span>
                                                    <div className="min-w-0 flex-1">
                                                        <p>{item.name}</p>
                                                        <p className="text-xs text-slate-400">{[optionText(item.variant), `${item.quantity} × ${formatMoney(item.price, item.currency)}`].filter(Boolean).join(', ')}</p>
                                                        {item.issue && <p className="text-xs text-red-500">{issueText[item.issue](item)}</p>}
                                                    </div>
                                                    <span className="shrink-0">{formatMoney(item.price * item.quantity, item.currency)}</span>
                                                </li>
                                            ))}
                                        </ul>
                                        <StoreSums sums={sums} />
                                    </section>
                                ))}
                            </div>
                        </Section>
                    </form>

                    <div className="w-full lg:sticky lg:top-6 lg:w-[340px]">
                        <OrderSummary quote={quote} applyCoupon={applyCoupon} removeCoupon={removeCoupon}>
                            {!quote.canCheckout && <p className="mb-3 text-xs text-red-500">Some items are not available. <Link href={cartPath} className="underline">Update your cart</Link></p>}
                            <button form="checkout" disabled={placing || !quote.canCheckout} className={`w-full text-white transition-all active:scale-95 disabled:opacity-60 ${marketplace.button}`}>{placing ? 'One moment...' : method === 'COD' ? 'Confirm order' : 'Confirm and pay'}</button>
                            {!isConfirmed && !knownNumber && <p className="mt-2 text-center text-xs text-slate-400">Next: enter the code from the SMS.</p>}
                        </OrderSummary>
                    </div>
                </div>
            </div>

            {askingCode && checkout && (
                <CheckoutCode
                    checkout={checkout}
                    resend={() => askCode(checkout.id)}
                    onSent={() => {}}
                    onVerified={(confirmed) => { setCheckout(confirmed); setAskingCode(false); placeOrder(confirmed) }}
                    onClose={() => { setAskingCode(false); setTimeout(() => document.getElementById('checkout-phone')?.focus()) }}
                />
            )}
        </div>
    )
}

export const Message = ({ title, text, link }) => (
    <div className="mx-6 flex min-h-[70vh] flex-col items-center justify-center text-center text-slate-400">
        <h1 className="text-2xl font-semibold sm:text-4xl">{title}</h1>
        {text && <p className="mt-3 max-w-md">{text}</p>}
        {link && <Link href={link.href} className="mt-6 rounded-lg bg-slate-800 px-6 py-2.5 text-sm text-white hover:bg-slate-900">{link.label}</Link>}
    </div>
)

export default Checkout
