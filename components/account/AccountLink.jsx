'use client'
import Link from "@/components/Link"
import { askAccount, useUser } from "@/lib/account"

// The way to the account, for every header. Without one it opens the dialog over the page. It has
// no look of its own. `live`: a preview does nothing. The children can be a function of the user.
const AccountLink = ({ live = true, mode = 'register', children, ...props }) => {
    const user = useUser()
    const label = user ? 'My account' : 'Sign in or create an account'
    const onClick = (event) => {
        if (live && user) return
        event.preventDefault()
        if (live) askAccount({ mode })
    }
    return <Link href="/profile" aria-label={label} title={label} onClick={onClick} {...props}>{typeof children === 'function' ? children(user) : children}</Link>
}

export default AccountLink
