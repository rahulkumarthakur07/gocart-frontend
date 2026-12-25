'use client'
import { MultiStoreNote, StoreHead, StoreSums } from "@/components/CartStore";
import Counter from "@/components/Counter";
import OrderSummary from "@/components/OrderSummary";
import PageTitle from "@/components/PageTitle";
import Link from "@/components/Link";
import Loading from "@/components/Loading";
import ProductImage from "@/components/ProductImage";
import { byStore, issueText, useCartQuote } from "@/lib/cart-quote";
import { formatMoney } from "@/lib/money";
import { optionText } from "@/lib/options";
import { deleteItemFromCart } from "@/lib/features/cart/cartSlice";
import { Trash2Icon } from "lucide-react";
import { knowQuote, trackCartStep } from "@/lib/ga";
import { useEffect, useRef } from "react";
import { useDispatch } from "react-redux";

export default function Cart() {

    const dispatch = useDispatch();

    const { quote, failed, applyCoupon, removeCoupon } = useCartQuote();

    // Once, when the cart is first on the screen.
    const shown = useRef(false)
    useEffect(() => {
        if (!quote?.items.length) return
        if (shown.current) return knowQuote(quote)
        shown.current = true
        trackCartStep('view_cart', quote)
    }, [quote])

    const handleDeleteItemFromCart = (key) => {
        dispatch(deleteItemFromCart({ key }))
    }

    if (failed) return (
        <div className="min-h-[80vh] mx-6 flex items-center justify-center text-slate-400">
            <h1 className="text-2xl sm:text-4xl font-semibold">Could not load your cart</h1>
        </div>
    );
    if (!quote) return <Loading />;

    const cartArray = quote.items;
    const groups = byStore(quote);

    return cartArray.length > 0 ? (
        <div className="min-h-screen mx-6 text-slate-800">

            <div className="max-w-7xl mx-auto ">
                {/* Title */}
                <PageTitle heading="My Cart" text="items in your cart" linkText="Add more" path="/shop" />

                <div className="flex items-start justify-between gap-5 max-lg:flex-col">

                    <div className="w-full max-w-4xl space-y-6">
                        <MultiStoreNote count={groups.length} className="bg-green-50 text-green-800" />
                        {groups.map(({ store, sums, items }) => (
                            <section key={store.id} aria-label={store.name} className="rounded-xl border border-slate-200 p-4 sm:p-5">
                                <StoreHead store={store} className="border-b border-slate-100 pb-4 text-slate-700" />
                                <ul className="divide-y divide-slate-100">
                                    {items.map((item) => (
                                        <li key={item.key} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 text-slate-600">
                                            <Link href={`/product/${item.id}`} className="flex shrink-0 items-center justify-center bg-slate-100 size-18 rounded-md">
                                                <ProductImage src={item.variant?.image || item.images[0]} className="h-14 w-auto" width={45} height={45} />
                                            </Link>
                                            <div className="min-w-0 flex-1 basis-40">
                                                <Link href={`/product/${item.id}`} className="block max-sm:text-sm">{item.name}</Link>
                                                <p className="text-xs text-slate-500">{optionText(item.variant) || item.category}</p>
                                                <p>{formatMoney(item.price, item.currency)}{item.offer && <span className="ml-2 text-xs text-slate-400 line-through">{formatMoney(item.basePrice, item.currency)}</span>}</p>
                                                {item.issue && <p className="text-xs text-red-500">{issueText[item.issue](item)}</p>}
                                            </div>
                                            <Counter itemKey={item.key} max={item.availableQuantity} />
                                            <p className="min-w-20 text-right max-sm:ml-auto">{formatMoney(item.price * item.quantity, item.currency)}</p>
                                            <button type="button" aria-label={`Remove ${item.name}`} onClick={() => handleDeleteItemFromCart(item.key)} className="text-red-500 hover:bg-red-50 p-2.5 rounded-full active:scale-95 transition-all">
                                                <Trash2Icon size={18} />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                                <StoreSums sums={sums} className="ml-auto max-w-64 border-t border-slate-100 pt-4 text-slate-700" />
                            </section>
                        ))}
                    </div>
                    <OrderSummary quote={quote} applyCoupon={applyCoupon} removeCoupon={removeCoupon} />
                </div>
            </div>
        </div>
    ) : (
        <div className="min-h-[80vh] mx-6 flex items-center justify-center text-slate-400">
            <h1 className="text-2xl sm:text-4xl font-semibold">Your cart is empty</h1>
        </div>
    )
}