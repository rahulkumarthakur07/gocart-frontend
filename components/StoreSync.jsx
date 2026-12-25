'use client'
import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import toast from "react-hot-toast"
import { useDispatch, useSelector } from "react-redux"
import { api } from "@/lib/api"
import { clearSession, getImpersonation, getToken } from "@/lib/auth-client"
import { setAddresses } from "@/lib/features/address/addressSlice"
import { setCart } from "@/lib/features/cart/cartSlice"
import { fetchCurrencies } from "@/lib/features/currency/currencySlice"
import { fetchProducts } from "@/lib/features/product/productSlice"
import { setRatings } from "@/lib/features/rating/ratingSlice"

const GUEST_CART_KEY = 'gocart_cart'

function readGuestCart() {
    try {
        const cart = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '{}')
        return cart && typeof cart === 'object' && !Array.isArray(cart) ? cart : {}
    } catch {
        return {}
    }
}

// Keeps Redux in step with the API. Guests keep their cart in localStorage; at login it is
// added to the cart saved on the account, and later changes are saved there.
export default function StoreSync() {
    const dispatch = useDispatch()
    const cartItems = useSelector(state => state.cart.cartItems)
    // Whose cart is in Redux: undefined while loading, null for a guest, else the token.
    const owner = useRef(undefined)
    const saved = useRef('')
    const saving = useRef(Promise.resolve())
    const loadingFor = useRef(undefined)
    const pathname = usePathname()
    const productStatus = useSelector(state => state.product.status)
    // The homepage and the shop show the whole catalogue. No other page needs it.
    const showsProducts = pathname === '/' || pathname === '/shop'
    // Dashboards have no cart.
    const isDashboard = /^\/(store|admin)(\/|$)/.test(pathname)

    // Declared before the loader so it cannot save the empty initial cart.
    useEffect(() => {
        const next = JSON.stringify(cartItems)
        if (owner.current === undefined || next === saved.current) return
        saved.current = next
        const token = owner.current
        if (!token) {
            localStorage.setItem(GUEST_CART_KEY, next)
            return
        }
        if (getImpersonation()) return
        // One save at a time, so an older cart never overwrites a newer one.
        saving.current = saving.current
            .then(() => api('/api/cart', { method: 'PUT', token, body: { cart: cartItems } }))
            .catch((error) => console.error('Could not save your cart:', error.message))
    }, [cartItems])

    useEffect(() => {
        dispatch(fetchCurrencies())
    }, [dispatch])

    useEffect(() => {
        if (showsProducts && productStatus === 'idle') dispatch(fetchProducts())
    }, [dispatch, showsProducts, productStatus])

    useEffect(() => {
        if (isDashboard) return

        const load = async () => {
            const token = getToken()
            if (owner.current === token || (token && loadingFor.current === token)) return
            owner.current = undefined
            loadingFor.current = token

            const show = (cart) => {
                saved.current = JSON.stringify(cart)
                owner.current = token
                dispatch(setCart(cart))
            }

            if (!token) {
                dispatch(setAddresses([]))
                dispatch(setRatings([]))
                show(readGuestCart())
                return
            }
            try {
                // The cart of an admin does not go into the vendor's account.
                const guest = getImpersonation() ? {} : readGuestCart()
                let { cart } = await api('/api/cart', { token })
                if (getToken() !== token) return
                if (Object.keys(guest).length) {
                    // The quantity on the screen counts. What is only in the account comes with it.
                    const merged = { ...cart, ...guest }
                    if (Object.keys(merged).length > Object.keys(guest).length) toast('We added the items you had saved in your account to your cart.')
                    // Removed first, so a second tab cannot add the same items again.
                    localStorage.removeItem(GUEST_CART_KEY)
                    cart = (await api('/api/cart', { method: 'PUT', token, body: { cart: merged } })).cart
                }
                const [addresses, ratings] = await Promise.all([
                    api('/api/addresses', { token }),
                    api('/api/ratings/me', { token }),
                ])
                if (getToken() !== token) return
                dispatch(setAddresses(addresses))
                dispatch(setRatings(ratings))
                show(cart)
            } catch (error) {
                if (error.status === 401 && getToken() === token && !getImpersonation()) clearSession()
                else console.error('Could not load your cart:', error.message)
            } finally {
                if (loadingFor.current === token) loadingFor.current = undefined
            }
        }

        load()
        window.addEventListener('gocart-auth', load)
        window.addEventListener('storage', load)
        return () => {
            window.removeEventListener('gocart-auth', load)
            window.removeEventListener('storage', load)
        }
    }, [dispatch, isDashboard])

    return null
}
