'use client'
import { useState } from 'react'
import { Boxes, ChartNoAxesColumn, House, Megaphone, Package, ShoppingBag, Users } from 'lucide-react'
import { Heading } from '../parts'
import { sampleLinks, sampleOrders, sampleProducts } from './data'
import { Initials } from './pieces'
import { Analytics, Customers, Home, Inventory, Marketing, Orders, Products, lowProducts, waitingOrders } from './screens'

const pages = [
    { name: 'Home', icon: House, Screen: Home },
    { name: 'Orders', icon: ShoppingBag, Screen: Orders },
    { name: 'Products', icon: Package, Screen: Products },
    { name: 'Inventory', icon: Boxes, Screen: Inventory },
    { name: 'Customers', icon: Users, Screen: Customers },
    { name: 'Analytics', icon: ChartNoAxesColumn, Screen: Analytics },
    { name: 'Marketing', icon: Megaphone, Screen: Marketing },
]

// The seller dashboard with a sample store, for visitors to try. Nothing is saved. What they
// change on one page shows on the others.
const Dashboard = () => {
    const [page, setPage] = useState('Home')
    const [orders, setOrders] = useState(sampleOrders)
    const [products, setProducts] = useState(sampleProducts)
    const [links, setLinks] = useState(sampleLinks)

    const onNext = (id) => setOrders((list) => list.map((order) => order.id === id ? { ...order, status: order.status + 1 } : order))
    const addStock = (id, by) => setProducts((list) => list.map((product) => product.id === id ? { ...product, stock: product.stock + by } : product))
    const onLive = (id) => setProducts((list) => list.map((product) => product.id === id ? { ...product, live: !product.live } : product))
    const onLink = (name) => setLinks((list) => list.map((link) => link.name === name ? { ...link, on: !link.on } : link))

    const { Screen } = pages.find(({ name }) => name === page)
    const badges = { Orders: waitingOrders(orders), Inventory: lowProducts(products) }

    return (
        <section id='dashboard' className='mx-auto max-w-7xl scroll-mt-4 px-4 pt-20 sm:px-6 sm:pt-28'>
            <Heading title='This is the dashboard you get'>Try it here. Ship an order or add some stock, then go back to Home and see the numbers follow.</Heading>

            <div className='dash mt-10 overflow-hidden rounded-2xl border border-slate-300 bg-slate-50 text-sm text-slate-600 shadow-2xl shadow-green-950/15 lg:grid lg:grid-cols-[13rem_1fr]'>
                <div className='flex min-w-0 flex-col border-slate-200 bg-white max-lg:border-b lg:border-r'>
                    <p className='px-6 pt-5 pb-3 text-2xl font-semibold text-slate-800 max-lg:hidden'><span className='text-green-600'>yeti</span>wize<span className='text-green-600'>.</span></p>
                    <div role='group' aria-label='Pages of the sample dashboard' className='flex gap-1 overflow-x-auto p-3 lg:flex-col'>
                        {pages.map(({ name, icon: Icon }) => (
                            <button key={name} type='button' aria-pressed={page === name} onClick={(event) => { setPage(name); event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' }) }} className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 ${page === name ? 'bg-green-50 font-medium text-green-800' : 'text-slate-700 hover:bg-slate-50'}`}>
                                <Icon size={18} /> {name}
                                {badges[name] > 0 && <span className='ml-auto min-w-5 rounded-full bg-green-700 px-1.5 text-center text-xs leading-5 text-white tabular-nums'>{badges[name]}</span>}
                            </button>
                        ))}
                    </div>
                    <div className='mt-auto flex items-center gap-3 border-t border-slate-200 p-4 max-lg:hidden'>
                        <Initials name='Tech Bazaar' />
                        <div><p className='font-medium text-slate-800'>Tech Bazaar</p><p className='text-xs'>Business plan</p></div>
                    </div>
                </div>
                <div className='min-w-0 p-4 sm:p-6 lg:min-h-200'>
                    <h3 className='mb-4 text-2xl font-semibold text-slate-800'>{page}</h3>
                    <Screen orders={orders} products={products} links={links} go={setPage} onNext={onNext} addStock={addStock} onLive={onLive} onLink={onLink} />
                </div>
            </div>
            <p className='mt-4 text-sm text-slate-600'>Sample store with example names and numbers.</p>
        </section>
    )
}

export default Dashboard
