'use client'
import { Philosopher, Poppins } from "next/font/google"
import { LayoutGridIcon, PhoneIcon } from "lucide-react"
import ViewLocation from "@/components/ViewLocation"
import { pictured } from "@/lib/shop-values"
import { Field, Go, useSite } from "../theme"
import { About, Art, Badge, Button, CategoryPicture, Contact, Deals, FooterLinks, MenuBar, Name, NoCategories, Price, Products, Promises, Quick, Rate, Reviews, SearchBox, Shot, SignUp, Tiles, Title, count, toCategory, useBare, useCategories } from "./kit"
import shopTheme from "./ShopSite"
import "./shelf.css"

// Shelf: a shop front with a strong bar, tinted categories and the deals with the time left.

const philosopher = Philosopher({ subsets: ["latin", "latin-ext"], weight: ["400", "700"], preload: false })
const poppins = Poppins({ subsets: ["latin", "latin-ext", "devanagari"], weight: ["400", "500", "600"], preload: false })

const Nav = ({ section }) => {
    const { store } = useSite()
    const categories = useCategories(12)
    return (
        <header className="sf-top">
            <div className="wrap mini"><a href={`tel:${store.contact}`}><PhoneIcon size={15} /> {store.contact}</a><Field as="span" section={section} name="text" placeholder="Line at the top" /></div>
            <MenuBar search={false} />
            <div className="band"><div className="wrap">
                {categories.length > 0 && (
                    <details>
                        <summary><LayoutGridIcon size={18} /> Categories</summary>
                        <div onClick={(event) => { event.currentTarget.parentNode.open = false }}>{categories.map((category) => <Go key={category.name} to={toCategory(category)}>{category.name} <small>{category.count}</small></Go>)}</div>
                    </details>
                )}
                <SearchBox />
                <ViewLocation store={store} className="place" />
            </div></div>
        </header>
    )
}

const Hero = ({ section }) => {
    const { store } = useSite()
    const bare = useBare(section, 'image')
    return (
        <div className={`sf-hero photo ${section.props.image ? 'own' : ''} ${bare ? 'bare' : ''}`}><div className="wrap">
            <div>
                <Field section={section} name="note" className="note" placeholder="Small line above" />
                <Title section={section} as="h1" fallback={store.name} />
                <Field section={section} name="text" placeholder="Text" className="line-clamp-4" />
                <Button section={section} to={{ name: 'products' }} />
            </div>
            {!bare && <div className="art"><Art section={section} src={pictured(store)?.images[0]} priority /></div>}
        </div></div>
    )
}

const Categories = ({ section }) => {
    const categories = useCategories(5)
    if (!categories.length) return <NoCategories />
    return (
        <div className="wrap part">
            <Title section={section} />
            <div className="kinds" data-count={categories.length}>{categories.map((category) => <Go key={category.name} to={toCategory(category)}><i><CategoryPicture category={category} /></i><b>{category.name}</b><span>{count(category.count, 'product')}</span></Go>)}</div>
        </div>
    )
}

const Promo = ({ section }) => <div className="wrap part"><Tiles section={section} size={2} /></div>

const Footer = ({ section }) => (
    <footer className="sf-foot">
        <div className="wrap"><div className="letter"><SignUp section={section} /></div></div>
        <div className="wrap cols"><About /><Contact /><FooterLinks /></div>
    </footer>
)

const Card = ({ product }) => (
    <article className="card">
        <div className="view"><Shot product={product} /><Badge product={product} /></div>
        <div className="facts"><Name product={product} /><Rate product={product} /><div className="end"><Price product={product} /><Quick product={product} /></div></div>
    </article>
)

export default shopTheme({
    theme: 'shelf',
    fonts: { '--display': philosopher.style.fontFamily, '--text': poppins.style.fontFamily },
    blocks: { nav: Nav, hero: Hero, categories: Categories, deals: Deals, promo: Promo, products: Products, reviews: Reviews, promises: Promises, footer: Footer },
    Card,
})
