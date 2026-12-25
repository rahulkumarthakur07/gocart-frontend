'use client'
import { useEffect, useState } from "react"
import { chooseCookies, cookieChoice, onConsent } from "@/lib/ga"

// On the privacy page, to change what was chosen before.
const CookieChoice = () => {
    const [choice, setChoice] = useState(null)
    useEffect(() => {
        const sync = () => setChoice(cookieChoice())
        sync()
        return onConsent(sync)
    }, [])
    return (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm">
            <p className="flex-1">Google Analytics of stores: <b className="font-medium text-slate-800">{choice === 'yes' ? 'allowed' : choice === 'no' ? 'not allowed' : 'not chosen yet'}</b></p>
            {choice !== 'no' && <button type="button" onClick={() => chooseCookies('no')} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-700">Do not allow</button>}
            {choice !== 'yes' && <button type="button" onClick={() => chooseCookies('yes')} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-700">Allow</button>}
        </div>
    )
}

export default CookieChoice
