'use client'
import { useState } from "react"
import { BanIcon, CalendarDaysIcon, CircleDollarSignIcon, ClockIcon, CreditCardIcon, PackageCheckIcon, PackageXIcon, RepeatIcon, ShoppingBasketIcon, StoreIcon, TagsIcon, UserRoundIcon, UsersIcon } from "lucide-react"
import Avatar from "@/components/Avatar"
import Link from "@/components/Link"
import Loading from "@/components/Loading"
import ProductImage from "@/components/ProductImage"
import DailyAreaChart from "@/components/dashboard/DailyAreaChart"
import KpiStrip from "@/components/dashboard/KpiStrip"
import OtherCurrencyNote from "@/components/dashboard/OtherCurrencyNote"
import RangePicker from "@/components/dashboard/RangePicker"
import StatCards from "@/components/dashboard/StatCards"
import StatusPill from "@/components/dashboard/StatusPill"
import { useLoaded } from "@/lib/loaded"
import { formatMoney } from "@/lib/money"
import { rangeQuery, useRange } from "@/lib/range"

const panel = "rounded-[14px] border border-slate-200 bg-white"
const day = (date) => new Date(date).toLocaleDateString(undefined, { dateStyle: 'medium' })

const Section = ({ title, action, children }) => (
    <section className="mt-8">
        <div className="mb-3 flex min-h-[42px] flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold text-slate-800">{title}</h2>{action}</div>
        {children}
    </section>
)

// rows: [{ id, lead, title, text, value, note }]
const RowsPanel = ({ title, href, empty, rows }) => (
    <section className={`${panel} p-5`}>
        <div className="flex items-center justify-between gap-3"><h3 className="font-medium text-slate-800">{title}</h3>{href && <Link href={href} className="text-sm text-green-700 hover:underline">See all</Link>}</div>
        {!rows.length ? <p className="py-8 text-center text-sm text-slate-400">{empty}</p> : (
            <ul className="mt-2 divide-y divide-slate-100 text-sm">
                {rows.map((row) => (
                    <li key={row.id} className="flex items-center gap-3 py-2.5">
                        {row.lead}
                        <div className="min-w-0 flex-1"><p className="truncate text-slate-800">{row.title}</p><p className="truncate text-xs text-slate-500">{row.text}</p></div>
                        <div className="shrink-0 text-right"><p className="tabular-nums text-slate-800">{row.value}</p>{row.note && <p className="text-xs text-slate-500">{row.note}</p>}</div>
                    </li>
                ))}
            </ul>
        )}
    </section>
)

// How many stores are on each plan.
const PlanBars = ({ plans }) => {
    const most = Math.max(1, ...plans.map(({ stores }) => stores))
    return (
        <section className={`${panel} p-5`}>
            <h3 className="font-medium text-slate-800">Plan distribution</h3>
            <ul className="mt-4 space-y-4 text-sm">
                {plans.map(({ id, name, stores }) => (
                    <li key={id}>
                        <p className="flex justify-between gap-3"><span className="text-slate-800">{name}</span><span className="tabular-nums">{stores} {stores === 1 ? 'store' : 'stores'}</span></p>
                        <div className="mt-1.5 h-2 rounded bg-slate-100"><div className="h-2 rounded bg-green-600" style={{ width: `${stores / most * 100}%` }} /></div>
                    </li>
                ))}
            </ul>
        </section>
    )
}

export default function AdminDashboard() {

    const [range, setRange] = useRange('30d')
    const { data, fresh, failed } = useLoaded(range && `/api/admin/analytics?${rangeQuery(range)}`)
    // Settings that have to be made, and what waits.
    const { data: home } = useLoaded('/api/admin/dashboard')
    const [chart, setChart] = useState('net')

    if (!data) return failed ? <p className="py-20 text-center text-slate-400">{failed}</p> : <Loading />

    const { overview, subscriptions, sales, period, recent, currency } = data
    const money = (value) => formatMoney(value, currency)
    const count = (value) => value.toLocaleString()
    const waiting = home ? [
        [home.pendingStores, 'store application', '/admin/approve'],
        [home.planRequests, 'plan request', '/admin/subscriptions'],
    ].filter(([number]) => number > 0) : []

    return (
        <div className="text-slate-500">
            {home?.smsReady === false && (
                <p className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">SMS is not set up, so guests cannot confirm their phone number and cannot place an order. <Link href="/admin/settings/integrations" className="font-medium underline">Set up SMS</Link></p>
            )}
            {home?.emailReady === false && (
                <p className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">Email is not set up, so nobody hears about an order and nobody can create an account. <Link href="/admin/settings" className="font-medium underline">Set up email</Link></p>
            )}
            {waiting.length > 0 && (
                <div className="mb-6 flex flex-wrap gap-x-8 gap-y-2 rounded-xl border border-slate-100 bg-white p-5 text-sm">
                    <p className="font-medium text-slate-800">Waiting for you</p>
                    {waiting.map(([number, name, href]) => <Link key={href} href={href} className="text-green-700">{number} {name}{number === 1 ? '' : 's'}</Link>)}
                </div>
            )}

            <StatCards cards={[
                { title: 'Total Vendors', value: count(overview.vendors), icon: StoreIcon },
                { title: 'Active Vendors', value: count(overview.activeVendors), icon: StoreIcon },
                { title: 'Suspended Vendors', value: count(overview.suspendedVendors), icon: BanIcon },
                { title: 'Pending Applications', value: count(overview.pendingVendors), icon: ClockIcon },
                { title: 'Total Customers', value: count(overview.customers), icon: UsersIcon },
                { title: 'Registered Users', value: count(overview.users), icon: UserRoundIcon },
                { title: 'Total Products', value: count(overview.products), icon: ShoppingBasketIcon },
                { title: 'Total Orders', value: count(overview.orders), icon: TagsIcon },
                { title: 'Completed Orders', value: count(overview.completedOrders), icon: PackageCheckIcon },
                { title: 'Cancelled Orders', value: count(overview.cancelledOrders), icon: PackageXIcon },
            ]} className="grid-cols-2 md:grid-cols-3 xl:grid-cols-5" />

            <Section title="Sales">
                <StatCards cards={[
                    { title: 'Gross Sales', value: money(sales.all.gross), icon: CircleDollarSignIcon },
                    { title: "Today's Sales", value: money(sales.today.net), icon: CalendarDaysIcon },
                    { title: "This Week's Sales", value: money(sales.week.net), icon: CalendarDaysIcon },
                    { title: "This Month's Sales", value: money(sales.month.net), icon: CalendarDaysIcon },
                    { title: 'Last 30 Days', value: money(sales.last30.net), icon: CalendarDaysIcon },
                ]} className="grid-cols-2 md:grid-cols-3 2xl:grid-cols-5" />
                <p className="mt-3 text-sm">Cancelled and unpaid online orders are left out. Gross is before refunds, the others are after them. Days are those of {data.timeZone.replace('_', ' ')}.</p>
                <OtherCurrencyNote count={sales.all.otherCurrencyOrders} currency={currency} />
            </Section>

            <Section title="Trends" action={<RangePicker range={range} onChange={setRange} period={fresh ? period : null} />}>
                {failed ? <p className="py-6 text-center text-slate-400">{failed}</p> : (
                    <div className={`space-y-4 transition-opacity ${fresh ? '' : 'opacity-50'}`} aria-busy={!fresh}>
                        <div className={`${panel} overflow-hidden`}>
                            <KpiStrip value={chart} onPick={setChart} className="md:grid-cols-3!" items={[
                                { id: 'net', label: 'Sales after refunds', value: money(period.net), now: period.net, before: period.previous.net },
                                { id: 'orders', label: 'Orders', value: count(period.orders), now: period.orders, before: period.previous.orders },
                                { id: 'vendors', label: 'New vendors', value: count(period.vendorSeries.reduce((sum, { added }) => sum + added, 0)) },
                            ]} />
                            <div className="p-5">
                                {chart === 'net' && <DailyAreaChart title="Sales per day" data={period.series} dataKey="sales" format={money} empty="No sales in this period" height={300} />}
                                {chart === 'orders' && <DailyAreaChart title="Orders per day" data={period.series} dataKey="orders" empty="No orders in this period" height={300} />}
                                {chart === 'vendors' && <DailyAreaChart title="All vendors, day by day" data={period.vendorSeries} dataKey="vendors" empty="No vendors yet" height={300} />}
                            </div>
                        </div>
                        <div className="grid gap-4 lg:grid-cols-2">
                            <RowsPanel title="Top vendors" empty="No sales in this period" rows={period.topVendors.map((row) => ({ id: row.id, lead: <Avatar src={row.logo} name={row.name} size={36} className="rounded-md" />, title: row.name, text: `@${row.username}`, value: money(row.sales), note: `${row.orders} ${row.orders === 1 ? 'order' : 'orders'}` }))} />
                            <RowsPanel title="Top selling products" empty="No sales in this period" rows={period.topProducts.map((row) => ({ id: row.id, lead: <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-100"><ProductImage src={row.image} alt="" width={36} height={36} className="size-9 object-cover" /></span>, title: row.name, text: row.store, value: `${row.units} sold`, note: money(row.sales) }))} />
                        </div>
                    </div>
                )}
            </Section>

            <Section title="Subscriptions" action={<Link href="/admin/subscriptions" className="text-sm text-green-700 hover:underline">See all</Link>}>
                <StatCards cards={[
                    { title: 'Total Subscriptions', value: count(subscriptions.total), icon: CreditCardIcon },
                    { title: 'Active', value: count(subscriptions.active), icon: CreditCardIcon },
                    { title: 'Free Plan', value: count(subscriptions.free), icon: CreditCardIcon },
                    { title: 'Paid', value: count(subscriptions.paid), icon: CreditCardIcon },
                    { title: 'Expired', value: count(subscriptions.expired), icon: ClockIcon },
                    { title: 'Trial', value: count(subscriptions.trialing), icon: ClockIcon },
                    { title: 'Monthly Recurring Revenue', value: money(subscriptions.mrr), icon: RepeatIcon },
                    { title: 'Subscription Revenue', value: money(subscriptions.revenue), icon: CircleDollarSignIcon },
                ]} />
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <PlanBars plans={subscriptions.plans} />
                    <RowsPanel title="Recent subscriptions" href="/admin/subscriptions" empty="No subscriptions yet" rows={recent.subscriptions.map((row) => ({ id: row.id, title: row.store.name, text: `${row.planName}, ${row.isRenewal ? 'renewed' : 'started'} ${day(row.startsAt)}`, value: row.price ? money(row.price) : 'Free', note: row.endsAt ? `until ${day(row.endsAt)}` : 'no end' }))} />
                </div>
            </Section>

            <Section title="Recent">
                <div className="grid gap-4 lg:grid-cols-2">
                    <RowsPanel title="Vendor registrations" href="/admin/stores" empty="No vendors yet" rows={recent.vendors.map((row) => ({ id: row.id, lead: <Avatar src={row.logo} name={row.name} size={36} className="rounded-md" />, title: row.name, text: row.user.name, value: <StatusPill value={row.status === 'approved' && !row.isActive ? 'Disabled' : row.status} />, note: day(row.createdAt) }))} />
                    <RowsPanel title="Platform activity" href="/admin/activity" empty="Nothing has happened yet" rows={recent.activity.map((row) => ({ id: row.id, title: `${row.label}: ${row.target}`, text: [row.actor, row.detail].filter(Boolean).join(', '), value: day(row.createdAt) }))} />
                </div>
            </Section>
        </div>
    )
}
