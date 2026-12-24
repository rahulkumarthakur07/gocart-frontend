'use client'
import { Rubik } from "next/font/google"
import { Field, Go, useSite } from "../theme"
import { About, Acts, AddButton, Art, Badge, Button, CategoryPicture, Contact, Deals as DealRow, Empty, FooterLinks, Fresh, Links, Logo, Name, NoCategories, PickNote, Cards, Price, Promises, Rate, Reviews, SearchBox, SeeAll, Shot, SignUp, Title, toCategory, useBanner, useBare, useCategories, useProducts } from "./kit"
import { useSelect } from "../parts"
import shopTheme from "./ShopSite"
import "./bazaar.css"

// Bazaar: a large search on a dark front, round categories and long shelves.

const rubik = Rubik({ subsets: ["latin", "latin-ext"], preload: false })

const Nav = () => {
    const { view } = useSite()
    return <header className="bz-top"><div className="wrap"><Logo /><nav aria-label="Main"><Links /></nav><Acts search={false} />{view.name !== 'home' && <SearchBox />}</div></header>
}

const Hero = ({ section }) => {
    const { store } = useSite()
    const categories = useCategories(5)
    return (
        <div className="bz-hero photo">
            {section.props.image && <div className="scene"><Art section={section} priority /></div>}
            <div className="wrap">
                <Title section={section} as="h1" fallback={store.name} />
                <SearchBox />
                {categories.length > 0 && <p>Popular here: {categories.map((category) => <Go key={category.name} to={toCategory(category)}>{category.name}</Go>)}</p>}
            </div>
        </div>
    )
}

const Categories = ({ section }) => {
    const categories = useCategories(16)
    if (!categories.length) return <NoCategories />
    return (
        <div className="wrap part">
            <Title section={section} />
            <div className="rounds" data-count={categories.length}>{categories.map((category) => <Go key={category.name} to={toCategory(category)}><i><CategoryPicture category={category} /></i>{category.name}</Go>)}</div>
        </div>
    )
}

const Banner = ({ section }) => {
    const { image, cover, to, full } = useBanner(section)
    const bare = useBare(section, 'heading', 'image')
    if (bare) return null
    return (
        <div className="wrap part"><div className="bz-banner">
            <Go to={to} aria-hidden="true" tabIndex={-1} className={`art ${full ? 'full' : ''}`}><Art section={section} src={image} cover={cover} /></Go>
            <div><Title section={section} /><Field section={section} name="text" placeholder="Text" /><Button section={section} to={to} className="btn hot" /></div>
        </div></div>
    )
}

const Deals = ({ section }) => <div className="bz-deals"><DealRow section={section} size={5} /></div>

const Products = ({ section }) => {
    const { store } = useSite()
    const select = useSelect(section, 'products')
    const products = useProducts(section, 12)
    return (
        <div className="wrap part">
            <Title section={section} />
            <PickNote section={section} select={select} />
            {products.length ? <Cards products={products} /> : <Empty>New products are on their way.</Empty>}
            {store.products.length > products.length && <div className="more"><SeeAll>{`View all ${store.products.length}`}</SeeAll></div>}
        </div>
    )
}

const Footer = ({ section }) => <footer className="bz-foot"><div className="wrap"><About /><FooterLinks /><Contact /><SignUp section={section} /></div></footer>

const Card = ({ product }) => (
    <article className="card">
        <div className="view"><Shot product={product} /><Badge product={product} /></div>
        <Name product={product} /><Price product={product} /><Rate product={product} /><AddButton product={product} />
    </article>
)

export default shopTheme({
    theme: 'bazaar',
    fonts: { '--display': rubik.style.fontFamily, '--text': rubik.style.fontFamily },
    blocks: { nav: Nav, hero: Hero, categories: Categories, banner: Banner, deals: Deals, products: Products, fresh: Fresh, promises: Promises, reviews: Reviews, footer: Footer },
    Card,
})
