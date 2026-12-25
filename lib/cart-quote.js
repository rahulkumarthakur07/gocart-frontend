import { useEffect, useRef, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { api } from "./api"
import { setCart } from "./features/cart/cartSlice"

export const issueText = {
    unavailable: () => 'No longer available',
    out_of_stock: () => 'Out of stock',
    choose_options: () => 'Choose a color or size on the product page',
    insufficient_stock: (item) => `Only ${item.availableQuantity} left`,
}

// The coupon goes along from the cart to the checkout, in this tab.
const COUPON_KEY = 'gocart_coupon'
const savedCoupon = () => { try { return sessionStorage.getItem(COUPON_KEY) || '' } catch { return '' } }
const saveCoupon = (code) => { try { code ? sessionStorage.setItem(COUPON_KEY, code) : sessionStorage.removeItem(COUPON_KEY) } catch { /* it is typed again */ } }

// The items by store, in the order they were added. sums is what the API says about that store,
// and missing when nothing of it can be ordered.
export function byStore(quote) {
    const groups = new Map()
    for (const item of quote.items) {
        if (!groups.has(item.store.id)) groups.set(item.store.id, { store: item.store, sums: quote.stores.find(({ id }) => id === item.store.id), items: [] })
        groups.get(item.store.id).items.push(item)
    }
    return [...groups.values()]
}

// The cart as the API prices it, so the total shown is the total charged at checkout.
export function useCartQuote() {
    const { cartItems } = useSelector(state => state.cart)
    const dispatch = useDispatch()

    const [quote, setQuote] = useState(null)
    const [couponCode, setCouponCode] = useState(savedCoupon)
    const [failed, setFailed] = useState(false)
    const latest = useRef(0)

    const fetchQuote = async (code = couponCode) => {
        const request = ++latest.current
        const data = await api('/api/cart/quote', { method: 'POST', body: { cart: cartItems, couponCode: code } })
        if (request !== latest.current) return data
        setQuote(data)
        setFailed(false)
        // Products that were deleted come back missing: drop them here too.
        if (Object.keys(data.cart).length < Object.keys(cartItems).length) dispatch(setCart(data.cart))
        return data
    }

    const applyCoupon = async (code) => {
        const data = await fetchQuote(code)
        if (data.couponError) throw new Error(data.couponError)
        setCouponCode(code)
        saveCoupon(code)
    }

    // quiet: the cart was ordered, so there is nothing to price again.
    const removeCoupon = ({ quiet } = {}) => {
        setCouponCode('')
        saveCoupon('')
        if (!quiet) fetchQuote('').catch(() => setFailed(true))
    }

    useEffect(() => {
        fetchQuote().catch(() => setFailed(true))
    }, [cartItems])

    return { quote, failed, fetchQuote, applyCoupon, removeCoupon }
}
