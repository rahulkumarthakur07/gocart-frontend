'use client'
import { ArrowRight, Check, Mail } from 'lucide-react'
import Link from '@/components/Link'
import { integrationIcons } from '@/components/integrations/icons'
import { useDefaultCurrency } from '@/lib/features/currency/currencySlice'
import { formatMoney } from '@/lib/money'
import { planFeatures } from '@/lib/plans'
import { Heading } from './parts'

// The plans on offer, and the apps they include, each with the first plan that has it.
const Plans = ({ plans }) => {
    const currency = useDefaultCurrency()
    if (!plans.length) return null

    const apps = plans.flatMap((plan, index) => (plan.integrations || [])
        .filter(({ key }) => !plans.slice(0, index).some((other) => (other.integrations || []).some((item) => item.key === key)))
        .map((item) => ({ ...item, plan: plan.name, icon: integrationIcons[item.key] || Mail })))

    return (
        <section className='bg-slate-100 py-20 sm:py-28'>
            <div className='mx-auto max-w-7xl px-6'>
                <div className='flex flex-wrap items-end justify-between gap-6'>
                    <Heading title={plans[0].price ? 'Plans that grow with you' : 'Start free, pay when you grow'}>{`Every store starts on ${plans[0].name}. Change your plan when you need more.`}</Heading>
                    <Link href='/pricing' className='inline-flex items-center gap-1.5 font-medium text-green-700 hover:underline'>Compare plans <ArrowRight size={16} /></Link>
                </div>

                <div className='mt-12 grid gap-5 md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]'>
                    {plans.map((plan) => (
                        <div key={plan.id} className={`rounded-2xl bg-white p-6 ${plan.isFeatured ? 'ring-2 ring-green-600' : ''}`}>
                            <h3 className='text-lg font-medium text-slate-800'>{plan.name}</h3>
                            <p className='mt-1 text-slate-600'>{plan.description}</p>
                            <p className='mt-5 text-3xl font-semibold text-slate-800'>{plan.price ? formatMoney(plan.price, currency) : 'Free'}{plan.price > 0 && <span className='text-base font-normal text-slate-600'> a month</span>}</p>
                            <ul className='mt-5 space-y-2 text-slate-700'>
                                {planFeatures(plan).slice(0, 4).map((feature) => <li key={feature} className='flex items-center gap-2'><Check size={16} className='shrink-0 text-green-700' /> {feature}</li>)}
                            </ul>
                        </div>
                    ))}
                </div>

                {apps.length > 0 && (
                    <div id='integrations' className='mt-16 scroll-mt-4'>
                        <h3 className='text-2xl font-semibold text-slate-800'>Connect the apps you use</h3>
                        <ul className='mt-6 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3'>
                            {apps.map((app) => (
                                <li key={app.key} className='flex gap-4 border-t border-slate-300 py-5'>
                                    <span className='grid size-11 shrink-0 place-items-center rounded-lg bg-green-100 text-green-700'><app.icon size={20} /></span>
                                    <div>
                                        <p className='flex flex-wrap items-baseline justify-between gap-x-3 font-medium text-slate-800'>{app.name}<span className='text-sm font-normal text-slate-600'>{app.plan} plan</span></p>
                                        <p className='mt-1 text-sm text-slate-600'>{app.description}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </section>
    )
}

export default Plans
