'use client'
import { Antonio, Plus_Jakarta_Sans } from "next/font/google"
import { ArrowUpRightIcon } from "lucide-react"
import { pictured } from "@/lib/shop-values"
import { Field, Go, useField, useSite } from "../theme"
import { About, Art, Badge, Cards, CategoryPicture, Contact, FooterLinks, MenuBar, Name, NoCategories, NoDeals, NoFresh, PickNote, Price, Promises, Quick, Rate, Reviews, SearchBox, SeeAll, Shot, SignUp, Slide, Tile, TimeLeft, Title, count, fitWord, toCategory, useCategories, useDeals, useFresh, useProducts } from "./kit"
import { useSelect } from "../parts"
import shopTheme from "./ShopSite"
import { Fragment } from "react"
import "./story.css"

// Story: tall letters on dark green with pictures floating beside them, then tiles in rich colors.

const antonio = Antonio({ subsets: ["latin", "latin-ext"], preload: false })
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin", "latin-ext"], preload: false })

const Nav = () => <header className="sy-top"><MenuBar search={false} /></header>

const Hero = ({ section }) => {
    const { store } = useSite()
    const heading = useField(section, 'heading') || store.name
    const float = (number) => {
        const product = !section.props[`image${number}`] && pictured(store, number - 1)
        return <Go to={product ? { name: 'product', id: product.id } : { name: 'products' }} aria-label={product ? product.name : 'All products'} className={`photo f${number}`}><Art section={section} name={`image${number}`} src={product && product.images[0]} priority={number < 3} /></Go>
    }
    return (
        <div className="sy-hero">
            <div className="wrap">
                {pictured(store) || section.props.image1 ? <div className="floats">{[1, 2, 3, 4].map((number) => <Fragment key={number}>{float(number)}</Fragment>)}</div> : null}
                <div className="words">
                    <div style={fitWord(heading, heading.length > 30 ? 62 : 92, .5, 86)}><Title section={section} as="h1" fallback={store.name} /></div>
                    <Field section={section} name="text" placeholder="Text" className="line-clamp-4" />
                </div>
            </div>
            <div className="wrap find"><SearchBox /></div>
        </div>
    )
}

const Products = ({ section }) => {
    const { store } = useSite()
    const select = useSelect(section, 'products')
    const products = useProducts(section, 4)
    return (
        <div className="wrap part">
            <div className="sy-head"><Title section={section} /><div><Field section={section} name="text" placeholder="Text" />{store.products.length > products.length && <SeeAll>{`See all ${store.products.length}`}</SeeAll>}</div></div>
            <PickNote section={section} select={select} />
            {products.length ? <Cards products={products} /> : <div className="empty">New products are on their way.</div>}
        </div>
    )
}

const Categories = ({ section }) => {
    const categories = useCategories(5)
    if (!categories.length) return <NoCategories />
    return (
        <div className="wrap part sy-cats">
            <Title section={section} />
            <div className="bento" data-count={categories.length}>{categories.map((category) => <Go key={category.name} to={toCategory(category)}><i className="go"><ArrowUpRightIcon size={20} /></i><span className="art"><CategoryPicture category={category} /></span><span className="words">{count(category.count, 'product')}<b>{category.name}</b></span></Go>)}</div>
        </div>
    )
}

const Deals = ({ section }) => {
    const products = useDeals(8)
    if (!products.length) return <NoDeals />
    return (
        <div className="sy-deals"><div className="wrap">
            <Slide label="deals" head={<div><Title section={section} /><TimeLeft products={products} /><Field section={section} name="text" placeholder="Text" /></div>}>{products.map((product) => <Card key={product.id} product={product} />)}</Slide>
        </div></div>
    )
}

const Fresh = ({ section }) => {
    const products = useFresh(6)
    if (!products.length) return <NoFresh />
    return (
        <div className="wrap part">
            <div className="see"><Title section={section} /><SeeAll to={{ name: 'products', params: { sort: 'new' } }} /></div>
            <div className="sy-fresh"><Cards products={products} /><Tile section={section} number={1} className="poster"><span className="btn">See it</span></Tile></div>
        </div>
    )
}

const Footer = ({ section }) => <footer className="sy-foot"><div className="wrap"><About /><SignUp section={section} /><Contact /><FooterLinks /></div></footer>

const Card = ({ product }) => (
    <article className="card">
        <div className="view"><Shot product={product} /><Badge product={product} /><Quick product={product} /></div>
        <Rate product={product} /><Name product={product} /><Price product={product} />
    </article>
)

export default shopTheme({
    theme: 'story',
    fonts: { '--display': `${antonio.style.fontFamily}, Impact, sans-serif`, '--text': jakarta.style.fontFamily },
    blocks: { nav: Nav, hero: Hero, products: Products, categories: Categories, deals: Deals, fresh: Fresh, reviews: Reviews, promises: Promises, footer: Footer },
    Card,
})
