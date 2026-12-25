import { XIcon } from 'lucide-react';
import React, { useState } from 'react'
import toast from 'react-hot-toast';
import { useNavigate } from '@/lib/navigation';
import { checkoutPath } from '@/lib/checkout';
import { formatMoney } from '@/lib/money';

// The classes of the marketplace. A themed store passes its own.
export const marketplace = {
    box: 'lg:max-w-[340px] bg-slate-50/30 border border-slate-200 rounded-xl',
    heading: 'text-xl font-medium text-slate-600',
    coupon: 'border border-slate-400 p-1.5 rounded',
    apply: 'bg-slate-600 px-3 rounded hover:bg-slate-800',
    button: 'bg-slate-700 py-2.5 rounded hover:bg-slate-900',
}

// What a cart costs, with the coupon. The cart shows a button to the checkout under it, and
// cartPath is where a shopper comes back to. The checkout passes its own button as children.
const OrderSummary = ({ quote, applyCoupon, removeCoupon, cartPath = '/cart', look = marketplace, children }) => {

    const navigate = useNavigate();
    const [couponCodeInput, setCouponCodeInput] = useState('');

    const coupon = quote.coupon;
    // Stores with different currencies are added up one by one: there is no combined total.
    const mixed = quote.stores.length > 1 && !quote.currency;
    const parts = mixed ? quote.stores : [quote];
    // How much more to buy for free delivery, for each store that offers it.
    const almostFree = quote.stores.filter((store) => store.deliveryFee > 0 && store.freeDeliveryFrom)
        .map((store) => ({ ...store, missing: store.freeDeliveryFrom - (store.total - store.deliveryFee) }));

    const handleCouponCode = async (event) => {
        event.preventDefault();
        const code = couponCodeInput.trim();
        if (!code) throw new Error('Enter a coupon code');
        await applyCoupon(code);
    }

    const checkout = () => {
        if (!quote.canCheckout) return toast.error('Some items are not available. Update your cart first.');
        navigate(checkoutPath(cartPath));
    }

    return (
        <div className={`w-full max-w-lg text-slate-500 text-sm p-7 ${look.box}`}>
            <h2 className={look.heading}>Order Summary</h2>
            <div className='mt-4 pb-4 border-b border-slate-200'>
                {!mixed && quote.stores.length > 1 && (
                    <ul className='mb-4 space-y-2 border-b border-slate-200 pb-4'>
                        {quote.stores.map((store) => (
                            <li key={store.id} className='flex justify-between gap-4'>
                                <span className='min-w-0 truncate'>{store.name}</span>
                                <span className='shrink-0 text-right font-medium'>{formatMoney(store.total, store.currency)}</span>
                            </li>
                        ))}
                    </ul>
                )}
                {parts.map((part) => (
                    <div key={part.id || 'all'} className={mixed ? 'mb-4' : ''}>
                        {mixed && <p className='mb-1 font-medium text-slate-600'>{part.name}</p>}
                        <div className='flex justify-between'>
                            <div className='flex flex-col gap-1 text-slate-400'>
                                <p>Subtotal:</p>
                                {part.offerDiscount > 0 && <p>Offers:</p>}
                                {coupon && <p>Coupon:</p>}
                                <p>{!mixed && quote.stores.length > 1 ? 'Total delivery:' : 'Delivery:'}</p>
                            </div>
                            <div className='flex flex-col gap-1 font-medium text-right'>
                                <p>{formatMoney(part.subtotal, part.currency)}</p>
                                {part.offerDiscount > 0 && <p>-{formatMoney(part.offerDiscount, part.currency)}</p>}
                                {coupon && <p>-{formatMoney(part.couponDiscount, part.currency)}</p>}
                                <p>{part.deliveryFee > 0 ? formatMoney(part.deliveryFee, part.currency) : 'Free'}</p>
                            </div>
                        </div>
                    </div>
                ))}
                {almostFree.map((store) => <p key={store.id} className='mt-2 text-xs text-green-600'>Add {formatMoney(store.missing, store.currency)} more{quote.storeCount > 1 && ` from ${store.name}`} for free delivery.</p>)}
                {
                    !coupon ? (
                        <>
                            <form onSubmit={e => toast.promise(handleCouponCode(e), { loading: 'Checking Coupon...', success: 'Coupon applied', error: (error) => error.message })} className='flex justify-center gap-3 mt-3'>
                                <input onChange={(e) => setCouponCodeInput(e.target.value)} value={couponCodeInput} type="text" placeholder='Coupon Code' aria-label='Coupon Code' className={`w-full outline-none ${look.coupon}`} />
                                <button className={`text-white active:scale-95 transition-all ${look.apply}`}>Apply</button>
                            </form>
                            {quote.couponError && <p className='mt-2 text-xs text-red-500'>{quote.couponError}</p>}
                        </>
                    ) : (
                        <div className='w-full flex items-center justify-center gap-2 text-xs mt-2'>
                            <p>Code: <span className='font-semibold ml-1'>{coupon.code.toUpperCase()}</span></p>
                            <p>{coupon.description}</p>
                            <button type='button' aria-label='Remove coupon' onClick={() => removeCoupon()} className='hover:text-red-700 transition'><XIcon size={18} /></button>
                        </div>
                    )
                }
            </div>
            <div className='flex flex-col gap-1 py-4'>
                {parts.map((part) => (
                    <div key={part.id || 'all'} className='flex justify-between text-base text-slate-700'>
                        <p>{mixed ? `Total, ${part.name}:` : 'Grand total:'}</p>
                        <p className='font-medium text-right'>{formatMoney(part.total, part.currency)}</p>
                    </div>
                ))}
            </div>
            {mixed && <p className='pb-3 text-xs text-slate-400'>These stores use different currencies, so each one has its own total.</p>}
            {children ?? <button type='button' onClick={checkout} className={`w-full text-white active:scale-95 transition-all ${look.button}`}>Checkout</button>}
        </div>
    )
}

export default OrderSummary
