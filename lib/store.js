import { configureStore } from '@reduxjs/toolkit'
import { trackCart } from './ga'
import cartReducer from './features/cart/cartSlice'
import productReducer from './features/product/productSlice'
import currencyReducer from './features/currency/currencySlice'
import addressReducer from './features/address/addressSlice'
import ratingReducer from './features/rating/ratingSlice'

// Tells the analytics of the store what the shopper put in the cart or took out. A cart that is loaded
// or emptied by an order is no such change.
const cartNews = ({ getState }) => (next) => (action) => {
    const changes = ['cart/addToCart', 'cart/removeFromCart', 'cart/deleteItemFromCart'].includes(action.type)
    const { key } = changes ? action.payload : {}
    const before = changes ? getState().cart.cartItems[key] ?? 0 : 0
    const result = next(action)
    if (changes) trackCart(key, (getState().cart.cartItems[key] ?? 0) - before)
    return result
}

export const makeStore = () => {
    return configureStore({
        reducer: {
            cart: cartReducer,
            product: productReducer,
            currency: currencyReducer,
            address: addressReducer,
            rating: ratingReducer,
        },
        middleware: (defaults) => defaults().concat(cartNews),
    })
}