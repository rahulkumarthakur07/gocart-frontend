'use client'
import { Figtree } from "next/font/google"
import { pictured } from "@/lib/shop-values"
import { Field, Go, useSite } from "../theme"
import { Acts, AddButton, Art, Badge, Button, Contact, FooterLinks, Links, Logo, Name, Price, PromiseList, Reviews, SearchBox, Shot, SignUp, Tabs, Title, useBare } from "./kit"
import shopTheme from "./ShopSite"
import "./frame.css"

// Frame: a pale panel on one strong color, and the products straight away.

const figtree = Figtree({ subsets: ["latin", "latin-ext"], preload: false })

const Nav = () => <header className="fr-top"><div className="wrap"><Logo /><nav aria-label="Main"><Links /></nav><SearchBox /><Acts search={false} /></div></header>

const Hero = ({ section }) => {
    const { store } = useSite()
    return (
        <div className="wrap fr-wall">
            <Tabs section={section} by="kind">{(tabs, cards) => <><div className="see"><Title section={section} as="h1" fallback={store.name} />{tabs}</div>{cards}</>}</Tabs>
        </div>
    )
}

const Feature = ({ section }) => {
    const { store } = useSite()
    const bare = useBare(section, 'heading', 'image')
    const product = !section.props.heading && !section.props.image && pictured(store, 3)
    const to = product ? { name: 'product', id: product.id } : { name: 'products' }
    if (bare) return null
    return (
        <div className="wrap"><div className="fr-feature">
            <Go to={to} className="photo"><Art section={section} src={pictured(store, 3)?.images[0]} /></Go>
            <div><Title section={section} /><Field section={section} name="text" placeholder="Text" /><Button section={section} to={to} /></div>
        </div></div>
    )
}

const Promises = ({ section }) => <div className="wrap fr-facts"><PromiseList section={section} /></div>

const Footer = ({ section }) => <footer className="fr-foot"><div className="wrap"><SignUp section={section} /><Contact /><FooterLinks /></div></footer>

const Card = ({ product }) => (
    <article className="card">
        <div className="top"><span>{product.category}</span><Badge product={product} /></div>
        <div className="view"><Shot product={product} /></div>
        <Name product={product} />
        <div className="foot"><Price product={product} /><AddButton product={product}>Add</AddButton></div>
    </article>
)

export default shopTheme({
    theme: 'frame',
    fonts: { '--display': figtree.style.fontFamily, '--text': figtree.style.fontFamily },
    blocks: { nav: Nav, hero: Hero, feature: Feature, reviews: Reviews, promises: Promises, footer: Footer },
    Card,
})
