'use client'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { ArrowRight } from 'lucide-react'
import Avatar from '@/components/Avatar'
import CategoriesMarquee from '@/components/CategoriesMarquee'
import Link from '@/components/Link'
import ProductCard from '@/components/ProductCard'
import { api } from '@/lib/api'
import { Heading } from './parts'

const views = {
    Newest: (products) => [...products].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    'Most reviewed': (products) => [...products].sort((a, b) => b.rating.length - a.rating.length),
    'On offer': (products) => products.filter((product) => product.offer),
}

// For shoppers: what the stores sell, then the stores.
const ShopShowcase = () => {
    const products = useSelector((state) => state.product.list)
    const [view, setView] = useState('Newest')
    const [stores, setStores] = useState([])

    useEffect(() => {
        api('/api/stores').then(setStores).catch(() => {})
    }, [])

    const names = Object.keys(views).filter((name) => views[name](products).length)
    // What can be bought comes first.
    const shown = [...views[view](products)].sort((a, b) => Boolean(b.inStock) - Boolean(a.inStock)).slice(0, 8)

    if (!products.length && !stores.length) return null

    return (
        <section className='mx-auto max-w-7xl px-6 py-20 sm:py-28'>
            <div className='flex flex-wrap items-end justify-between gap-6'>
                <Heading title='Here to shop?'>Browse what the stores on Yetiwize are selling.</Heading>
                <Link href='/shop' className='inline-flex items-center gap-1.5 font-medium text-green-700 hover:underline'>See all products <ArrowRight size={16} /></Link>
            </div>

            {products.length > 0 && (
                <>
                    <div className='mt-8 -mb-4 sm:-my-10'><CategoriesMarquee /></div>
                    <div role='group' aria-label='Products to show' className='mt-10 flex flex-wrap gap-2'>
                        {names.map((name) => (
                            <button key={name} type='button' aria-pressed={view === name} onClick={() => setView(name)} className={`rounded-full border px-4 py-2 text-sm transition ${view === name ? 'border-green-700 bg-green-100 font-medium text-green-900' : 'border-slate-300 text-slate-700 hover:border-slate-400'}`}>{name}</button>
                        ))}
                    </div>
                    <div className='mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4 sm:[&_img]:max-h-36 sm:[&>a>div:first-child]:h-56 [&>a>div:last-child]:max-w-none'>
                        {shown.map((product) => <ProductCard key={product.id} product={product} compact />)}
                    </div>
                </>
            )}

            {stores.length > 0 && (
                <div className='mt-16'>
                    <div className='flex items-end justify-between gap-6'>
                        <h3 className='text-2xl font-semibold text-slate-800'>Stores on Yetiwize</h3>
                        <Link href='/stores' className='inline-flex items-center gap-1.5 font-medium text-green-700 hover:underline'>See all stores <ArrowRight size={16} /></Link>
                    </div>
                    <div className='mt-6 grid gap-4 sm:grid-cols-2'>
                        {stores.slice(0, 4).map((store) => (
                            <Link key={store.id} href={`/b/${store.slug}`} className='flex items-center gap-4 rounded-2xl border border-slate-200 p-4 transition hover:border-green-600'>
                                <Avatar src={store.logo} name={store.name} size={64} className='shrink-0 rounded-lg' />
                                <div className='min-w-0'>
                                    <p className='font-medium text-slate-800'>{store.name}</p>
                                    <p className='mt-0.5 line-clamp-2 text-sm text-slate-600'>{store.description}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            )}
        </section>
    )
}

export default ShopShowcase
