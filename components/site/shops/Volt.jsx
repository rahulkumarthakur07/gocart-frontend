'use client'
import { Barlow, Big_Shoulders_Display } from "next/font/google"
import { ArrowRightIcon, StarIcon } from "lucide-react"
import { pictured } from "@/lib/shop-values"
import { Field, Go, useField, useSite } from "../theme"
import { About, Art, Badge, Button, CategoryPicture, Contact, FooterLinks, MenuBar, Name, NoCategories, Price, Promises, Quick, Reviews, SeeAll, Shot, SignUp, Tabs, Title, count, fitLine, fitWord, toCategory, useBanner, useBare, useCategories } from "./kit"
import shopTheme from "./ShopSite"
import "./volt.css"

// Volt: neon on black, cut corners and letters as large as the page.

const shoulders = Big_Shoulders_Display({ subsets: ["latin", "latin-ext"], preload: false })
const barlow = Barlow({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], preload: false })

// The categories in a strip that moves. It is drawn four times, so it is longer than any screen.
const Tape = () => {
    const names = useCategories(6).map(({ name }) => name)
    if (!names.length) return null
    return <div className="vt-tape" aria-hidden="true"><div>{[0, 1, 2, 3].map((run) => <div key={run}>{[...names, 'New in', 'Offers'].map((name) => <span key={name}>{name}<i /></span>)}</div>)}</div></div>
}

const Nav = () => {
    const { view } = useSite()
    return <header className="vt-top"><MenuBar />{view.name === 'home' && <Tape />}</header>
}

const Hero = ({ section }) => {
    const { store } = useSite()
    const heading = useField(section, 'heading') || store.name
    return (
        <div className={`vt-hero photo ${section.props.image ? 'own' : ''}`}>
            <Art section={section} src={pictured(store)?.images[0]} priority />
            <div className="wrap" style={fitLine(heading, 300, .43, 92)}><Title section={section} as="h1" fallback={store.name} /></div>
        </div>
    )
}

const Story = ({ section }) => {
    const { store } = useSite()
    const bare = useBare(section, 'text', 'image')
    const plain = useBare(section, 'image')
    if (bare) return null
    return (
        <div className={`wrap part vt-story ${plain ? 'plain' : ''}`}>
            <div>
                <Title section={section} />
                {store.rating.count > 0 && <p className="score-line"><strong>{store.rating.average.toFixed(1)}<small>/5</small></strong><StarIcon size={20} fill="currentColor" /> {count(store.rating.count, 'review')}</p>}
                <Field section={section} name="text" placeholder="Text" />
                <Button section={section} to={{ name: 'products' }} />
            </div>
            {!plain && <div className="photo"><Art section={section} src={pictured(store, 5)?.images[0]} /></div>}
        </div>
    )
}

const Categories = ({ section }) => {
    const categories = useCategories(3)
    if (!categories.length) return <NoCategories />
    return (
        <div className="wrap part vt-cats">
            <Title section={section} />
            <div data-count={categories.length}>{categories.map((category) => <Go key={category.name} to={toCategory(category)}><span className="photo"><CategoryPicture category={category} /></span><b>{category.name}</b><span className="under">See {count(category.count, 'product')} <ArrowRightIcon size={18} /></span></Go>)}</div>
        </div>
    )
}

const Banner = ({ section }) => {
    const { image, cover, to, full } = useBanner(section)
    const heading = useField(section, 'heading') || ''
    const bare = useBare(section, 'heading', 'image')
    if (bare) return null
    return (
        <div className="vt-banner"><div className="wrap">
            <div style={fitWord(heading, 230, .45, 90)}><Title section={section} /></div>
            <Go to={to} aria-hidden="true" tabIndex={-1} className={`photo ${full ? 'full' : ''}`}><Art section={section} src={image} cover={cover} /></Go>
            <Field section={section} name="text" placeholder="Text" /><Button section={section} to={to} className="btn dark" />
        </div></div>
    )
}

const Products = ({ section }) => (
    <div className="wrap part vt-products"><Title section={section} /><Tabs section={section} by="category" size={9} label="Categories">{(tabs, cards) => <>{tabs}{cards}{tabs && <div className="more"><SeeAll>See all products</SeeAll></div>}</>}</Tabs></div>
)

const Footer = ({ section }) => {
    const { store } = useSite()
    return (
        <footer className="vt-foot">
            <div className="wrap cols"><About /><SignUp section={section} /><Contact /><FooterLinks /></div>
            <Tape />
            <div className="wrap giant" aria-hidden="true" style={fitLine(store.name, 420, .45, 90)}>{store.name}</div>
        </footer>
    )
}

const Card = ({ product }) => (
    <article className="card">
        <div className="view"><Shot product={product} /><Badge product={product} /></div>
        <div className="foot"><div><Name product={product} /><Price product={product} /></div><Quick product={product} /></div>
    </article>
)

export default shopTheme({
    theme: 'volt',
    fonts: { '--display': `${shoulders.style.fontFamily}, Impact, sans-serif`, '--text': barlow.style.fontFamily },
    blocks: { nav: Nav, hero: Hero, story: Story, categories: Categories, banner: Banner, products: Products, promises: Promises, reviews: Reviews, footer: Footer },
    Card,
})
