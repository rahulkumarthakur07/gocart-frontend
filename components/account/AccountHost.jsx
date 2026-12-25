'use client'
import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"
import { accountLook, hostAccount } from "@/lib/account"

const AccountDialog = dynamic(() => import("./AccountDialog"), { ssr: false })

// Draws the account dialog over any page. askAccount() in lib/account.js opens it.
const AccountHost = () => {
    const [asked, setAsked] = useState(null)
    const answer = useRef(null)

    useEffect(() => hostAccount(({ storeSlug, ...options }) => new Promise((resolve) => {
        // A second click while it is open changes nothing.
        if (answer.current) return resolve(null)
        answer.current = resolve
        setAsked({ ...options, look: accountLook(storeSlug) })
    })), [])

    if (!asked) return null
    return <AccountDialog {...asked} onDone={(result) => {
        const resolve = answer.current
        answer.current = null
        setAsked(null)
        resolve?.(result)
    }} />
}

export default AccountHost
