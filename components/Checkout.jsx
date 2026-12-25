'use client'
import { useEffect, useRef, useState } from "react"
import { ArrowLeftIcon, CheckCircle2Icon } from "lucide-react"
import { useSearchParams } from "next/navigation"
import toast from "react-hot-toast"
import { useDispatch, useSelector } from "react-redux"
import { MultiStoreNote, StoreHead, StoreSums } from "@/components/CartStore"
import CheckoutCode, { sendCode } from "@/components/CheckoutCode"
import Link from "@/components/Link"
import Loading from "@/components/Loading"
import OrderSummary, { marketplace } from "@/components/OrderSummary"
import PhoneInput from "@/components/PhoneInput"
import ProductImage from "@/components/ProductImage"
import Required from "@/components/Required"
import { api } from "@/lib/api"
import { getStoredUser, getToken } from "@/lib/auth-client"
import { byStore, issueText, useCartQuote } from "@/lib/cart-quote"
import { cartPathOf, checkoutError, sameEmail, savedCheckout, saveCheckout } from "@/lib/checkout"
import { clearCart } from "@/lib/features/cart/cartSlice"
import { productsChanged } from "@/lib/features/product/productSlice"
import { formatMoney } from "@/lib/money"
import { rememberOrder } from "@/lib/my-orders"
import { useNavigate } from "@/lib/navigation"
import { optionText } from "@/lib/options"
import { forgetLinks, linksFor } from "@/lib/share-links"

const field = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none focus:border-green-500 disabled:bg-slate-50"
const EMPTY = { name: '', phone: '', street: '', city: '', state: '', zip: '', country: 'Nepal' }

const Section = ({ title, text, children }) => (
    <section className="rounded-xl border border-slate-200 p-5 sm:p-6">
        <h2 className="text-lg font-medium text-slate-700">{title}</h2>
        {text && <p className="mt-0.5 text-slate-400">{text}</p>}
        <div className="mt-4">{children}</div>
    </section>
)

// Who gets the order and where, for everybody: no account is needed. The email address is
// confirmed with a code, and then the order is placed. Nothing typed here is kept in the browser.
const Checkout = () => {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const cartPath = cartPathOf(useSearchParams().get('back'))
    const { cartItems } = useSelector((state) => state.cart)
    // Only somebody who is signed in has saved addresses.
    const addresses = useSelector((state) => state.address.list)
    const { quote, failed, fetchQuote, applyCoupon, removeCoupon } = useCartQuote()

    const [place, setPlace] = useState(EMPTY)
    // The id of a saved address, '' for the form, or null until the shopper chooses.
    const [pickedAddress, setPickedAddress] = useState(null)
    const [email, setEmail] = useState('')
    const [emailError, setEmailError] = useState('')
    const [placing, setPlacing] = useState(false)
    // Set at once, so a second click finds it before the button is drawn again.
    const busy = useRef(false)
    const done = useRef(false)
    // The address that gets or got a code. See lib/checkout.js.
    const [checkout, setCheckoutState] = useState(null)
    const [askingCode, setAskingCode] = useState(false)
    const emailInput = useRef(null)

    const setCheckout = (next) => { setCheckoutState(next); saveCheckout(next) }
    const isConfirmed = Boolean(checkout?.verified && checkout.until > Date.now() && sameEmail(checkout.email, email))
    const addressId = pickedAddress ?? addresses[0]?.id ?? ''

    useEffect(() => {
        const user = getToken() && getStoredUser()
        const saved = savedCheckout()
        setCheckoutState(saved)
        setEmail(saved?.email || user?.email || '')
        if (user) setPlace((current) => ({ ...current, name: current.name || user.name }))
    }, [])

    const onPlace = (e) => setPlace({ ...place, [e.target.name]: e.target.value })
    const refuseEmail = (message) => {
        setEmailError(message)
        emailInput.current?.focus()
    }

    // The browser has checked the fields. The order waits until the email address is confirmed,
    // and is then placed with what the form says.
    const onSubmit = async (event) => {
        event.preventDefault()
        if (busy.current) return
        if (!quote.canCheckout) return toast.error('Some items are not available. Update your cart first.')
        if (isConfirmed) return placeOrder(checkout)
        // The code that was sent a moment ago still works.
        if (checkout && !checkout.verified && checkout.until > Date.now() && sameEmail(checkout.email, email)) return setAskingCode(true)

        busy.current = true
        setPlacing(true)
        setEmailError('')
        try {
            const sent = await sendCode(email, cartItems, checkout?.id)
            setCheckout(sent)
            setEmail(sent.email)
            setAskingCode(true)
        } catch (error) {
            refuseEmail(checkoutError(error))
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
            const order = await api('/api/orders', {
                method: 'POST',
                body: {
                    verificationId: confirmed.id,
                    email: confirmed.email,
                    ...(addressId ? { addressId } : { address: place }),
                    cart: cartItems,
                    paymentMethod: 'COD',
                    couponCode: quote.coupon?.code,
                    expectedTotals: quote.stores.map(({ id, total, currency }) => ({ storeId: id, total, currency: currency.code })),
                    ...linksFor(storeIds),
                },
            })
            done.current = true
            rememberOrder(order)
            setCheckout(null)
            forgetLinks(storeIds)
            removeCoupon({ quiet: true })
            dispatch(clearCart())
            dispatch(productsChanged())
            toast.success('Order placed', { id: pending })
            // The cart is empty now: "back" skips this page.
            navigate(`/orders/${order.number}?placed=1`, { replace: true })
        } catch (error) {
            const reason = error.data?.reason
            toast.error(checkoutError(error), { id: pending })
            if (reason === 'verify_email' || reason === 'already_placed') setCheckout(null)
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
    const input = (name, label, props) => (
        <label className="block">{label}{props.required && <Required />}
            <input name={name} value={place[name]} onChange={onPlace} disabled={placing} className={field} {...props} />
        </label>
    )

    return (
        <div className="mx-6 text-sm text-slate-500">
            <div className="mx-auto mb-24 max-w-7xl">
                <Link href={cartPath} className="mt-8 inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800"><ArrowLeftIcon size={16} /> Back to cart</Link>
                <h1 className="mb-6 mt-3 text-2xl font-semibold text-slate-800">Checkout</h1>

                <div className="flex items-start gap-6 max-lg:flex-col">
                    <form id="checkout" onSubmit={onSubmit} className="w-full min-w-0 flex-1 space-y-6">
                        <Section title="Contact" text="You do not need an account.">
                            <label className="block">Email<Required />
                                <input ref={emailInput} type="email" name="email" autoComplete="email" maxLength={254} value={email} disabled={placing} onChange={(e) => { setEmail(e.target.value); setEmailError('') }} aria-invalid={Boolean(emailError)} aria-describedby="checkout-email-note" placeholder="name@example.com" className={field} required />
                            </label>
                            <p id="checkout-email-note" aria-live="polite" className={`mt-1.5 flex items-center gap-1.5 text-xs ${emailError ? 'text-red-500' : isConfirmed ? 'text-green-600' : 'text-slate-400'}`}>
                                {emailError || (isConfirmed ? <><CheckCircle2Icon size={14} /> Confirmed</> : 'We send a 6-digit code here to confirm your order, then your invoice and news about it.')}
                            </p>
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
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {input('name', 'Full name', { autoComplete: 'name', maxLength: 80, required: true })}
                                    <div>
                                        <label htmlFor="checkout-phone">Phone<Required /></label>
                                        <PhoneInput id="checkout-phone" name="phone" value={place.phone} onChange={(phone) => setPlace({ ...place, phone })} className="mt-1 h-11 rounded-lg border border-slate-200 bg-white focus-within:border-green-500" required />
                                    </div>
                                    <div className="sm:col-span-2">{input('street', 'Street and house', { autoComplete: 'street-address', maxLength: 200, required: true })}</div>
                                    {input('city', 'City', { autoComplete: 'address-level2', maxLength: 80, required: true })}
                                    {input('state', 'State or province', { autoComplete: 'address-level1', maxLength: 80, required: true })}
                                    {input('zip', 'Zip code', { autoComplete: 'postal-code', maxLength: 20 })}
                                    {input('country', 'Country', { autoComplete: 'country-name', maxLength: 80, required: true })}
                                </div>
                            )}
                        </Section>

                        <Section title="Payment">
                            <label className="flex items-center gap-2 text-slate-700"><input type="radio" name="payment" checked readOnly className="accent-green-700" /> Cash on delivery</label>
                            {groups.length > 1 && <p className="mt-1.5 text-xs text-slate-400">You pay each store when its delivery arrives.</p>}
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
                            <button form="checkout" disabled={placing || !quote.canCheckout} className={`w-full text-white transition-all active:scale-95 disabled:opacity-60 ${marketplace.button}`}>{placing ? 'One moment...' : isConfirmed ? 'Place order' : 'Continue'}</button>
                            {!isConfirmed && <p className="mt-2 text-center text-xs text-slate-400">Next: enter the code from your email.</p>}
                        </OrderSummary>
                    </div>
                </div>
            </div>

            {askingCode && checkout && (
                <CheckoutCode
                    checkout={checkout}
                    cart={cartItems}
                    onSent={setCheckout}
                    onVerified={(confirmed) => { setCheckout(confirmed); setAskingCode(false); placeOrder(confirmed) }}
                    onClose={() => { setAskingCode(false); setTimeout(() => emailInput.current?.focus()) }}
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
