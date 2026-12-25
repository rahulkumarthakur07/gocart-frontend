'use client'
import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import Link from "@/components/Link"
import { chooseCookies, isAsking, onConsent, trackProductLink } from "@/lib/ga"

// Asks before a store's Google Analytics is loaded, and hears the clicks on products.
const ShopAnalytics = () => {
    const pathname = usePathname()
    const [asking, setAsking] = useState(false)
    const isDashboard = /^\/(store|admin)(\/|$)/.test(pathname)

    useEffect(() => onConsent(() => setAsking(isAsking())), [])
    useEffect(() => {
        const onClick = (event) => {
            const link = event.target.closest?.('a[href]')
            if (link) trackProductLink(link.href)
        }
        document.addEventListener('click', onClick, true)
        return () => document.removeEventListener('click', onClick, true)
    }, [])

    if (!asking || isDashboard) return null
    const button = "rounded-lg border border-slate-800 px-5 py-2 font-medium"
    return (
        <section aria-label="Cookies" className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-3xl flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-lg sm:p-5">
            <p className="min-w-0 flex-1 basis-72">This store would like to count visits and orders with Google Analytics, which uses cookies. Shopping works the same without it. <Link href="/privacy" className="underline">Privacy policy</Link></p>
            <div className="flex gap-2">
                <button type="button" onClick={() => chooseCookies('no')} className={`${button} bg-white text-slate-800 hover:bg-slate-50`}>No thanks</button>
                <button type="button" onClick={() => chooseCookies('yes')} className={`${button} bg-slate-800 text-white hover:bg-slate-900`}>Allow</button>
            </div>
        </section>
    )
}

export default ShopAnalytics
