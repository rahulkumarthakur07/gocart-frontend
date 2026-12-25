import { useEffect, useRef, useState } from "react"
import { getStoredUser } from "./auth-client"
import { canvasProps, isDesigned, readable } from "./site-design"

// ---- Asking for an account

let open = null
// components/account/AccountHost.jsx draws the dialog, over whatever page is open.
export const hostAccount = (handler) => {
    open = handler
    return () => { if (open === handler) open = null }
}

// Opens the dialog. mode: 'register' or 'login'. values: what the form starts with, { name, email,
// phone, address }. storeSlug: the store whose look it takes, on a page that is not the store's
// own. Resolves with { user, created } once somebody is signed in, or null if it was closed.
export const askAccount = (options = {}) => open ? open(options) : Promise.resolve(null)

// Who is signed in, for the header. Undefined until the browser has said.
export function useUser() {
    const [user, setUser] = useState()
    useEffect(() => {
        const sync = () => setUser(getStoredUser())
        sync()
        window.addEventListener('gocart-auth', sync)
        window.addEventListener('storage', sync)
        return () => {
            window.removeEventListener('gocart-auth', sync)
            window.removeEventListener('storage', sync)
        }
    }, [])
    return user
}

// ---- The look of a store, for the dialog

const KEY = 'gocart_store_look'
let current = null

const channel = (value) => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
const luminance = (hex) => [1, 3, 5].reduce((sum, at, index) => sum + channel(parseInt(hex.slice(at, at + 2), 16) / 255) * [0.2126, 0.7152, 0.0722][index], 0)
const long = (color = '') => /^#[0-9a-f]{3}$/i.test(color) ? `#${[...color.slice(1)].map((c) => c + c).join('')}` : /^#[0-9a-f]{6}/i.test(color) ? color.slice(0, 7) : null
const contrast = (a, b) => {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (light + 0.05) / (dark + 0.05)
}

// Every theme names its colors in its own way. This reads them from the page as it is drawn, and
// the two that a vendor can change from the design, because a cart is drawn without it.
function readLook(element, page) {
    const css = getComputedStyle(element)
    const value = (name) => css.getPropertyValue(name).trim()
    const heading = element.querySelector('h1, h2')
    const { background, primary } = page.theme ? page.design || {} : {}
    const canvas = canvasProps(page).style
    const text = { font: css.fontFamily, headingFont: heading && getComputedStyle(heading).fontFamily, headingWeight: heading && getComputedStyle(heading).fontWeight }

    if (page.theme === 'playful') return { ...text, bg: '#ffffff', ink: value('--color-play-ink'), button: primary || value('--color-play-ink'), accent: primary || value('--color-play-violet'), radius: '28px', buttonRadius: '999px', fieldRadius: '16px' }
    if (page.theme === 'loom') return { ...text, bg: background || value('--loom-paper') || '#f5f8f6', ink: value('--loom-cloth') || '#12382f', button: primary || value('--loom-cloth') || '#12382f', accent: primary || value('--loom-accent') || '#c22c45', radius: '0px', buttonRadius: '0px', fieldRadius: '0px' }
    if (page.theme) return { ...text, bg: background || value('--bg'), ink: value('--ink'), button: primary || value('--btn'), accent: primary || value('--accent'), radius: value('--r'), buttonRadius: value('--rb'), fieldRadius: value('--rs') }
    if (isDesigned(page)) return {
        font: canvas['--st-font'] || text.font, headingFont: canvas['--st-heading-font'] || canvas['--st-font'] || text.font, headingWeight: String(canvas['--st-heading-weight']),
        bg: canvas['--st-bg'], ink: canvas['--st-text'], button: canvas['--st-primary'], accent: canvas['--st-primary'], radius: canvas['--st-radius'], buttonRadius: canvas['--st-button-radius'], fieldRadius: canvas['--st-radius-small'],
    }
    const { background: bg, text: ink } = page.look || {}
    return { ...text, ...(bg && { bg }), ...(ink && { ink }) }
}

// Called by a store's page. Kept for this tab, so the checkout still knows it after a reload.
function showStoreLook(element, store, page) {
    const look = { slug: store.slug, name: store.name, logo: store.logo, ...readLook(element, page) }
    current = look
    try {
        sessionStorage.setItem(KEY, JSON.stringify(look))
    } catch {
        // The checkout then has the look of the marketplace.
    }
    return () => { if (current === look) current = null }
}

// A ref for the page of a store, that keeps its look for the dialog.
export function useStoreLook(store, page, live) {
    const element = useRef(null)
    useEffect(() => {
        if (live && element.current) return showStoreLook(element.current, store, page)
    }, [store, page, live])
    return element
}

function lookOf(slug) {
    if (current && (!slug || current.slug === slug)) return current
    if (!slug) return null
    try {
        const saved = JSON.parse(sessionStorage.getItem(KEY))
        return saved?.slug === slug ? saved : null
    } catch {
        return null
    }
}

// { store, style }: the CSS variables of account.css. What a store leaves out, or what could not
// be read on its background, is the marketplace's.
export function accountLook(slug) {
    const look = lookOf(slug) || {}
    const bg = long(look.bg) || '#ffffff'
    const given = long(look.ink)
    const ink = given && contrast(given, bg) >= 4.5 ? given : readable(bg)
    const button = long(look.button) || '#0f6b34'
    const accent = [look.accent, look.button].map(long).find((color) => color && contrast(color, bg) >= 3) || (look.slug ? ink : '#0f6b34')
    const optional = { '--ac-font': look.font, '--ac-heading-font': look.headingFont, '--ac-heading-weight': look.headingWeight, '--ac-radius': look.radius, '--ac-button-radius': look.buttonRadius, '--ac-field-radius': look.fieldRadius }
    // A unit is needed inside calc() and min().
    const written = Object.entries(optional).filter(([, value]) => value).map(([name, value]) => [name, value === '0' ? '0px' : value])
    return {
        store: look.slug ? { name: look.name, logo: look.logo } : null,
        style: { '--ac-bg': bg, '--ac-ink': ink, '--ac-button': button, '--ac-on-button': readable(button), '--ac-accent': accent, ...Object.fromEntries(written) },
    }
}
