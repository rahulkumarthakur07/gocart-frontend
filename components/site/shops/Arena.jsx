'use client'
import { Archivo } from "next/font/google"
import Link from "@/components/Link"
import { pictured } from "@/lib/shop-values"
import { Field, Go, useSite } from "../theme"
import { About, Art, Badge, Button, Contact, FooterLinks, Fresh, MenuBar, Name, Price, Products, Promises, Quick, Reviews, Shot, SignUp, Tiles, Title, useBanner, useBare } from "./kit"
import shopTheme from "./ShopSite"
import "./arena.css"

// Arena: one picture as wide as the screen, wide bold letters and rows of four.

const archivo = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], preload: false })

const Nav = ({ section }) => (
    <header className="ar-top">
        <div className="mini"><div className="wrap"><Field as="span" section={section} name="text" placeholder="Line at the top" /><Link href="/orders">Track an order</Link></div></div>
        <MenuBar orders={false} />
    </header>
)

const Hero = ({ section }) => {
    const { store } = useSite()
    return (
        <div className={`ar-hero photo ${section.props.image ? 'own' : ''}`}>
            <Art section={section} src={pictured(store)?.images[0]} priority />
            <div className="wrap">
                <Title section={section} as="h1" fallback={store.name} />
                <Field section={section} name="text" placeholder="Text" className="line-clamp-3" />
                <Button section={section} to={{ name: 'products' }} className="btn lite" />
            </div>
        </div>
    )
}

const Promo = ({ section }) => {
    const { store } = useSite()
    const bare = useBare(section, 'heading1', 'image1')
    if (bare || !store) return null
    return <div className="wrap part"><Title section={section} /><Tiles section={section} size={4}>{section.props.button && <span className="btn lite">{section.props.button}</span>}</Tiles></div>
}

const Banner = ({ section }) => {
    const { image, cover, to, full } = useBanner(section)
    const bare = useBare(section, 'heading', 'image')
    if (bare) return null
    return (
        <div className="wrap part"><div className="ar-banner">
            <div><Title section={section} /><Field section={section} name="text" placeholder="Text" /><Button section={section} to={to} className="under" /></div>
            <Go to={to} aria-hidden="true" tabIndex={-1} className={`photo ${full ? 'full' : ''}`}><Art section={section} src={image} cover={cover} /></Go>
        </div></div>
    )
}

const Footer = ({ section }) => <footer className="ar-foot"><div className="wrap"><About /><FooterLinks /><Contact /><SignUp section={section} /></div></footer>

const Card = ({ product }) => (
    <article className="card">
        <div className="view"><Shot product={product} /><Badge product={product} /><Quick product={product} /></div>
        <Name product={product} /><Price product={product} />
    </article>
)

export default shopTheme({
    theme: 'arena',
    fonts: { '--display': archivo.style.fontFamily, '--text': archivo.style.fontFamily },
    blocks: { nav: Nav, hero: Hero, products: Products, fresh: Fresh, promo: Promo, banner: Banner, reviews: Reviews, promises: Promises, footer: Footer },
    Card,
})
