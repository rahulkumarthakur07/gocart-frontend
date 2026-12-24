'use client'
import { clearSession, getStoredUser } from "@/lib/auth-client"
import { CircleHelp, CircleUser, ExternalLink, LogOut, Menu, Plug, Search, X } from "lucide-react"
import Link from "@/components/Link"
import Avatar from "../Avatar"
import ProfileMenu from "../ProfileMenu"
import { ActionSlot } from "./PageAction"
import QuickSearch from "./QuickSearch"
import SectionTabs, { Count } from "./SectionTabs"
import WaitingMenu from "./WaitingMenu"
import { usePathname } from "next/navigation"
import { useNavigate } from "@/lib/navigation"
import { Fragment, useEffect, useState } from "react"

// A link stays active on its own page and on pages that start with one of its `paths`.
export const isActive = (link, pathname) => link.href === pathname || Boolean(link.paths?.some((path) => pathname.startsWith(path)))

// Links with the same `section` share one item of the menu, which opens the first of them. The
// others are tabs on those pages. A section with one link left, for staff, is just that link.
const menuOf = (links) => {
    const items = []
    for (const link of links) {
        const item = link.section && items.find(({ section }) => section === link.section)
        if (item) item.links.push(link)
        else items.push({ section: link.section, group: link.group, links: [link] })
    }
    return items.map(({ section, group, links: [first, ...others] }) => ({
        name: others.length ? section : first.name,
        href: first.href,
        icon: others.length && first.sectionIcon || first.icon,
        group,
        links: [first, ...others],
        count: [first, ...others].reduce((sum, { count }) => sum + (count || 0), 0),
    }))
}

// links: [{ name, href, icon, paths, section, sectionIcon, group, count, finds }]
// waiting: what the bell shows, or nothing for no bell. storeHref: the page shoppers see.
const DashboardShell = ({ badge, links, profile, waiting, storeHref, children }) => {
    const pathname = usePathname()
    const navigate = useNavigate()
    const [searchOpen, setSearchOpen] = useState(false)
    const [mobileOpen, setMobileOpen] = useState(false)
    const [user, setUser] = useState(null)
    const [slot, setSlot] = useState(null)

    useEffect(() => {
        setUser(getStoredUser())
    }, [])

    useEffect(() => {
        if (!mobileOpen) return
        const onKey = (event) => event.key === 'Escape' && setMobileOpen(false)
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
    }, [mobileOpen])

    const menu = menuOf(links)
    const isOpen = (item) => item.links.some((link) => isActive(link, pathname))
    const current = menu.find(isOpen) || menu[0]
    const quick = menu.slice(0, 4)

    const displayName = profile?.name || user?.name || 'Yetiwize'
    const displayEmail = profile?.email || user?.email || ''
    const displayImage = profile?.image || user?.image || null

    const handleLogout = () => {
        clearSession()
        navigate('/', { replace: true })
    }

    const logo = (
        <Link href="/" className="flex items-start text-2xl font-semibold text-slate-700">
            <span><span className="text-green-600">yeti</span>wize<span className="text-green-600">.</span></span>
            <span className="ml-0.5 rounded-full bg-green-50 px-1.5 py-0.5 text-[10px] font-semibold text-green-800">{badge}</span>
        </Link>
    )

    const sidebar = (
        <div className="flex h-full flex-col bg-white">
            <div className="flex h-16 shrink-0 items-center px-5">{logo}</div>

            <nav aria-label="Menu" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2 [scrollbar-width:thin]">
                {menu.map((item, index) => {
                    const active = isOpen(item)
                    const showGroup = Boolean(item.group) && item.group !== menu[index - 1]?.group
                    return (
                        <Fragment key={item.href}>
                            {showGroup && <p className="px-3 pb-1 pt-4 text-xs text-slate-400">{item.group}</p>}
                            <Link
                                href={item.href}
                                onClick={() => setMobileOpen(false)}
                                aria-current={active ? 'page' : undefined}
                                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${active ? 'bg-green-50 font-medium text-green-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'}`}
                            >
                                <item.icon size={18} className={active ? 'text-green-700' : 'text-slate-400'} />
                                {item.name}
                                <Count value={item.count} className="ml-auto" />
                            </Link>
                        </Fragment>
                    )
                })}
            </nav>

            <div className="border-t border-slate-100 p-3">
                <div className="flex items-center gap-3 px-2 py-2">
                    <Avatar src={displayImage} name={displayName} size={36} />
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{displayName}</p>
                        <p className="truncate text-xs text-slate-400">{displayEmail}</p>
                    </div>
                </div>
            </div>
        </div>
    )

    return (
        <div className="dash flex min-h-screen bg-slate-50">
            {/* Stays in place while the page scrolls. A long menu scrolls by itself. */}
            <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-slate-100 md:block">{sidebar}</aside>

            {mobileOpen && (
                <div className="fixed inset-0 z-40 md:hidden">
                    <button className="absolute inset-0 bg-slate-900/30" onClick={() => setMobileOpen(false)} aria-label="Close menu" />
                    <div className="absolute left-0 top-0 h-full w-64 shadow-lg">
                        {sidebar}
                        <button className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-50" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                            <X size={18} />
                        </button>
                    </div>
                </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-slate-100 bg-white px-4 sm:px-6">
                    {searchOpen ? (
                        <>
                            <QuickSearch links={links} autoFocus className="flex-1 md:hidden" onDone={() => setSearchOpen(false)} />
                            <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-50 md:hidden" onClick={() => setSearchOpen(false)} aria-label="Close search">
                                <X size={18} />
                            </button>
                        </>
                    ) : <div className="md:hidden">{logo}</div>}
                    <QuickSearch links={links} className="hidden w-full max-w-sm md:block" />
                    <div className={`ml-auto flex items-center gap-1 sm:gap-2 ${searchOpen ? 'max-md:hidden' : ''}`}>
                        <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-50 md:hidden" onClick={() => setSearchOpen(true)} aria-label="Search">
                            <Search size={18} />
                        </button>
                        {storeHref && (
                            <Link href={storeHref} target="_blank" className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-2 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-800 sm:px-3">
                                <ExternalLink size={16} className="max-sm:size-[18px]" /> <span className="max-sm:sr-only">View store</span>
                            </Link>
                        )}
                        {waiting && <WaitingMenu items={waiting} />}
                        <ProfileMenu
                            src={displayImage}
                            name={displayName}
                            items={[
                                { label: 'Profile', href: '/profile', icon: CircleUser },
                                ...(!user?.staff || user?.store ? [{ label: 'Integrations', href: pathname.startsWith('/admin') ? '/admin/integrations' : '/store/integrations', icon: Plug }] : []),
                                { label: 'Help', href: '/', icon: CircleHelp },
                                { label: 'Logout', onClick: handleLogout, icon: LogOut, danger: true },
                            ]}
                        />
                    </div>
                </header>

                <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-10">
                    <div className="mb-4 flex min-h-10 flex-wrap items-center justify-between gap-3">
                        <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">{current.name}</h1>
                        <div ref={setSlot} className="empty:hidden" />
                    </div>
                    {current.links.length > 1 && <SectionTabs label={current.name} tabs={current.links} isActive={(tab) => isActive(tab, pathname)} className="mb-5" />}
                    <ActionSlot value={slot}>{children}</ActionSlot>
                </main>
            </div>

            <nav aria-label="Main pages" className="fixed inset-x-0 bottom-0 z-30 grid grid-flow-col auto-cols-fr border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] text-[11px] md:hidden">
                {quick.map((item) => {
                    const active = item === current
                    return (
                        <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={`flex flex-col items-center gap-1 py-2 ${active ? 'font-medium text-green-800' : 'text-slate-500'}`}>
                            <span className="relative">
                                <item.icon size={20} />
                                <Count value={item.count} className="absolute -right-4 -top-1.5 scale-90" />
                            </span>
                            {item.name}
                        </Link>
                    )
                })}
                <button type="button" data-tour="menu" onClick={() => setMobileOpen(true)} aria-haspopup="menu" className={`flex flex-col items-center gap-1 py-2 ${quick.includes(current) ? 'text-slate-500' : 'font-medium text-green-800'}`}>
                    <Menu size={20} /> More
                </button>
            </nav>
        </div>
    )
}

export default DashboardShell
