'use client'
import Image from 'next/image'
import { CheckIcon, PackageIcon, StoreIcon } from 'lucide-react'
import { assets } from '@/assets/assets'
import { Card, Tag } from '@/components/landing/parts'
import { useDefaultCurrency } from '@/lib/features/currency/currencySlice'
import { formatMoney } from '@/lib/money'

export const field = 'mt-1.5 block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-700 focus:ring-3 focus:ring-green-700/15 aria-invalid:border-red-500'
export const label = 'block text-sm font-medium text-slate-700'
export const submit = 'mt-2 h-12 w-full cursor-pointer rounded-lg bg-green-700 font-medium text-white transition hover:bg-green-800 active:scale-[0.99] disabled:cursor-default disabled:opacity-60'
export const link = 'cursor-pointer font-medium text-green-700 underline-offset-4 hover:underline'

// What went wrong with the whole form.
export const Problem = ({ children }) => children ? <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{children}</p> : null

const steps = ['Order placed', 'Packed', 'On its way']

// The frame of the sign-in pages, the same for sellers, shoppers and staff: the form, and next to
// it on a wide screen what is behind it.
const AuthShell = ({ heading, subtitle, children }) => {
    const currency = useDefaultCurrency()
    return (
        <div className="mx-4 my-6 sm:mx-6 sm:my-10">
            <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white lg:min-h-160 lg:grid-cols-2">
                <div className="flex flex-col justify-center px-5 py-10 sm:px-14 lg:py-14">
                    <div className="mx-auto w-full max-w-md">
                        <h1 className="text-3xl font-semibold tracking-tight text-balance text-forest sm:text-4xl">{heading}</h1>
                        <p className="mt-2 text-pretty wrap-anywhere text-slate-600">{subtitle}</p>
                        <div className="mt-8">{children}</div>
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-12 bg-forest p-14 text-green-50 max-lg:hidden">
                    <div aria-hidden="true" className="relative mx-auto w-full max-w-sm pt-4">
                        <Card className="w-72 p-5! shadow-xl shadow-black/20">
                            <div className="flex items-center justify-between"><b className="font-semibold">New order</b><Tag>Paid on delivery</Tag></div>
                            <div className="mt-4 flex items-center gap-3">
                                <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-slate-100"><Image src={assets.lamp} alt="" className="h-10 w-auto" /></span>
                                <div><p>Table lamp</p><p className="text-slate-500">{formatMoney(29, currency)}</p></div>
                            </div>
                        </Card>
                        <Card className="-mt-3 ml-auto w-60 p-5! shadow-xl shadow-black/20">
                            <ol className="space-y-3">
                                {steps.map((step, index) => (
                                    <li key={step} className="flex items-center gap-3">
                                        <span className={`grid size-6 shrink-0 place-items-center rounded-full ${index < 2 ? 'bg-green-700 text-white' : 'bg-green-100 text-green-800'}`}>{index < 2 ? <CheckIcon size={14} /> : <PackageIcon size={14} />}</span>
                                        {step}
                                    </li>
                                ))}
                            </ol>
                        </Card>
                    </div>
                    <div>
                        <p className="text-2xl font-semibold text-balance">One sign-in for selling and shopping.</p>
                        <ul className="mt-5 space-y-3 text-green-100">
                            <li className="flex gap-3"><StoreIcon size={20} className="mt-0.5 shrink-0" /> Sellers and their staff go straight to the dashboard: orders, stock and customers.</li>
                            <li className="flex gap-3"><PackageIcon size={20} className="mt-0.5 shrink-0" /> Shoppers find their orders and saved address, in every store.</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default AuthShell
