'use client'
import { CircleHelp, CircleUser, LogOut, Package, Plug, Search, ShoppingBag, ShoppingCart, X } from "lucide-react";
import Image from "next/image";
import Link from "@/components/Link";
import { askAccount } from "@/lib/account";
import mark from "@/assets/mark.png";
import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import ProfileMenu from "@/components/ProfileMenu";
import { clearSession, getStoredUser, homePathFor, signInPath } from "@/lib/auth-client";
import { useNavigate } from "@/lib/navigation";
import { isStaff } from "@/lib/permissions";

const Navbar = () => {

    const navigate = useNavigate();

    const [search, setSearch] = useState('')
    const [searchOpen, setSearchOpen] = useState(false)
    const [user, setUser] = useState(null)
    const searchInput = useRef(null)
    const cartCount = useSelector(state => state.cart.total)

    const handleSearch = (e) => {
        e.preventDefault()
        navigate(`/shop?search=${encodeURIComponent(search)}`)
        setSearchOpen(false)
    }

    useEffect(() => {
        if (searchOpen) searchInput.current?.focus()
    }, [searchOpen])

    useEffect(() => {
        const syncUser = () => setUser(getStoredUser())
        syncUser()
        window.addEventListener('gocart-auth', syncUser)
        window.addEventListener('storage', syncUser)
        return () => {
            window.removeEventListener('gocart-auth', syncUser)
            window.removeEventListener('storage', syncUser)
        }
    }, [])

    const handleLogout = () => {
        clearSession()
        navigate('/', { replace: true })
    }

    // One button for everybody. Sellers go on to their dashboard, shoppers back to this page. At
    // the checkout the dialog opens over the page, so nothing they typed is lost.
    const signIn = (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return
        event.preventDefault()
        if (window.location.pathname === '/checkout') askAccount({ mode: 'login' })
        else navigate(signInPath())
    }

    const profileItems = user ? [
        { label: 'Profile', href: '/profile', icon: CircleUser },
        { label: homePathFor(user) === '/orders' ? 'My Orders' : 'Dashboard', href: homePathFor(user), icon: ShoppingBag },
        ...(homePathFor(user) === '/orders' || isStaff(user) ? [] : [{ label: 'Integrations', href: homePathFor(user) === '/admin' ? '/admin/integrations' : '/store/integrations', icon: Plug }]),
        { label: 'Help', href: '/', icon: CircleHelp },
        { label: 'Logout', onClick: handleLogout, icon: LogOut, danger: true },
    ] : []

    return (
        <nav className="relative bg-white">
            <div className="mx-6">
                <div className="flex items-center justify-between max-w-7xl mx-auto py-4  transition-all">

                    <Link href="/" className={`flex items-center gap-2 shrink-0 sm:mr-10 text-2xl sm:text-4xl font-semibold text-slate-700 ${searchOpen ? 'max-sm:hidden' : ''}`}>
                        <Image src={mark} alt="" width={40} height={40} className="size-8 sm:size-10 shrink-0 object-contain" />
                        <span className="relative">
                            <span className="text-green-600">yeti</span>wize<span className="text-green-600 text-3xl sm:text-5xl leading-0">.</span>
                            <p className="absolute text-[10px] sm:text-xs font-semibold -top-1.5 sm:-top-1 -right-6 sm:-right-8 px-2 sm:px-3 p-0.5 rounded-full flex items-center gap-2 text-white bg-green-500">
                                com
                            </p>
                        </span>
                    </Link>

                    {/* Desktop Menu */}
                    <div className="hidden sm:flex items-center gap-3 md:gap-4 lg:gap-6 2xl:gap-8 text-slate-600 max-lg:text-sm">
                        <Link href="/" className="max-md:hidden">Home</Link>
                        <Link href="/shop">Shop</Link>
                        <Link href="/#features" className="max-lg:hidden">Features</Link>
                        <Link href="/stores">Stores</Link>
                        <Link href="/pricing" className="max-md:hidden">Plans</Link>

                        <form onSubmit={handleSearch} className="hidden xl:flex items-center w-52 2xl:w-xs text-sm gap-2 bg-slate-100 px-4 py-3 rounded-full">
                            <Search size={18} className="text-slate-600" />
                            <input className="w-full bg-transparent outline-none placeholder-slate-600" type="text" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} required />
                        </form>

                        <Link href="/cart" className="relative flex items-center gap-2 text-slate-600">
                            <ShoppingCart size={18} />
                            Cart
                            <button className="absolute -top-1 left-3 text-[8px] text-white bg-slate-600 size-3.5 rounded-full">{cartCount}</button>
                        </Link>
                        <Link href="/orders" className="whitespace-nowrap">My orders</Link>

                        {user ? (
                            <div className="flex items-center gap-3">
                                <Link href={homePathFor(user)} className="text-sm">Hi, {user.name.split(' ')[0]}</Link>
                                <ProfileMenu src={user.image} name={user.name} items={profileItems} />
                            </div>
                        ) : (
                            <Link href="/login" onClick={signIn} className="whitespace-nowrap px-4 lg:px-6 py-2 bg-green-700 hover:bg-green-800 transition text-white rounded-full">
                                Sign in
                            </Link>
                        )}

                    </div>

                    {/* Mobile search and user */}
                    <div className={`flex items-center gap-1 sm:hidden ${searchOpen ? 'min-w-0 flex-1' : ''}`}>
                        {searchOpen ? (
                            <form onSubmit={handleSearch} className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm">
                                <Search size={18} className="shrink-0 text-slate-600" />
                                <input
                                    ref={searchInput}
                                    className="w-full bg-transparent outline-none placeholder-slate-600"
                                    type="text"
                                    placeholder="Search products"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    required
                                />
                            </form>
                        ) : (
                            <button type="button" onClick={() => setSearchOpen(true)} className="rounded-full p-2 text-slate-600" aria-label="Search products">
                                <Search size={18} />
                            </button>
                        )}
                        {!searchOpen && (
                            <>
                                <Link href="/orders" aria-label="My orders" className="rounded-full p-2 text-slate-600"><Package size={18} /></Link>
                                <Link href="/cart" aria-label={`Cart, ${cartCount} items`} className="relative rounded-full p-2 text-slate-600">
                                    <ShoppingCart size={18} />
                                    {cartCount > 0 && <span className="absolute right-0 top-0 grid min-w-4 place-items-center rounded-full bg-slate-600 px-1 text-[10px] leading-4 text-white">{cartCount}</span>}
                                </Link>
                            </>
                        )}
                        {searchOpen && (
                            <button type="button" onClick={() => setSearchOpen(false)} className="rounded-full p-2 text-slate-600" aria-label="Close search">
                                <X size={18} />
                            </button>
                        )}
                        {user ? (
                            <ProfileMenu src={user.image} name={user.name} items={profileItems} />
                        ) : (
                            <Link href="/login" onClick={signIn} className={`whitespace-nowrap px-3.5 py-1.5 bg-green-700 hover:bg-green-800 text-sm transition text-white rounded-full ${searchOpen ? 'hidden' : ''}`}>
                                Sign in
                            </Link>
                        )}
                    </div>
                </div>
            </div>
            <hr className="border-gray-300" />
        </nav>
    )
}

export default Navbar
