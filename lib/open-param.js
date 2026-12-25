import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"

// What is open beside a list: a click, or ?open= from an email. It is taken out of the address, so
// that the same one can be asked for again.
export function useOpen() {
    const asked = useSearchParams().get('open')
    const [open, setOpen] = useState(null)
    useEffect(() => {
        if (!asked) return
        setOpen(asked)
        const others = new URLSearchParams(window.location.search)
        others.delete('open')
        window.history.replaceState(null, '', `${window.location.pathname}${others.size ? `?${others}` : ''}`)
    }, [asked])
    return [open, setOpen]
}
