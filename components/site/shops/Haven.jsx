'use client'
import { Instrument_Sans, Newsreader } from "next/font/google"
import { ArrowRightIcon, ChevronRightIcon } from "lucide-react"
import { pictured } from "@/lib/shop-values"
import { Field, Go, useSite } from "../theme"
import { About, AddButton, Art, Badge, Button, CategoryPicture, Contact, Deals, Empty, FooterLinks, Fresh as FreshRow, MenuBar, Name, NoCategories, PickNote, Price, Promises, Quick, Rate, Reviews, SeeAll, Shot, SignUp, Tiles, Title, toCategory, useCategories, useProducts } from "./kit"
import { useSelect } from "../parts"
import shopTheme from "./ShopSite"
import "./haven.css"

// Haven: cream paper, quiet letters and pictures in arches.

const newsreader = Newsreader({ subsets: ["latin", "latin-ext"], preload: false })
const instrument = Instrument_Sans({ subsets: ["latin", "latin-ext"], preload: false })

const Nav = () => <header className="hv-top"><MenuBar /></header>

const Hero = ({ section }) => {
    const { store } = useSite()
    const arch = (name, index) => {
        const product = !section.props[name] && pictured(store, index)
        return <Go to={product ? { name: 'product', id: product.id } : { name: 'products' }} aria-label={product ? product.name : 'All products'} className={`photo a${index + 1}`}><Art section={section} name={name} src={product && product.images[0]} priority /></Go>
    }
    return (
        <div className="wrap hv-hero">
            <div>
                <Title section={section} as="h1" fallback={store.name} />
                <Field section={section} name="text" placeholder="Text" className="line-clamp-4" />
                <Button section={section} to={{ name: 'products' }}><ArrowRightIcon size={18} /></Button>
            </div>
            {(pictured(store) || section.props.image) && <div className="arches">{arch('image', 0)}{arch('image2', 1)}{arch('image3', 2)}</div>}
        </div>
    )
}

const Products = ({ section }) => {
    const { store } = useSite()
    const select = useSelect(section, 'products')
    const products = useProducts(section, 6)
    return (
        <div className="wrap part">
            <div className="see"><Title section={section} />{store.products.length > products.length && <SeeAll />}</div>
            <PickNote section={section} select={select} />
            {products.length ? (
                <div className="lying">{products.map((product) => (
                    <article key={product.id}>
                        <div className="view"><Shot product={product} /></div>
                        <div><Name product={product} /><small>{product.category}</small><Rate product={product} /><Price product={product} /><AddButton product={product} /></div>
                    </article>
                ))}</div>
            ) : <Empty>New products are on their way.</Empty>}
        </div>
    )
}

const Categories = ({ section }) => {
    const categories = useCategories(6)
    if (!categories.length) return <NoCategories />
    return (
        <div className="wrap part">
            <Title section={section} />
            <div className="hv-kinds">{categories.map((category) => <Go key={category.name} to={toCategory(category)}><i><CategoryPicture category={category} /></i>{category.name} <ChevronRightIcon size={18} /></Go>)}</div>
        </div>
    )
}

const Fresh = ({ section }) => <div className="hv-band"><FreshRow section={section} size={5} /></div>
const Promo = ({ section }) => <div className="wrap part"><Tiles section={section} size={3}><span className="under">View details <ArrowRightIcon size={16} /></span></Tiles></div>
const OnOffer = ({ section }) => <div className="hv-deals"><Deals section={section} size={4} /></div>

const Footer = ({ section }) => <footer className="hv-foot"><div className="wrap"><About /><FooterLinks /><Contact /><SignUp section={section} /></div></footer>

const Card = ({ product }) => (
    <article className="card">
        <div className="view"><Shot product={product} /><Badge product={product} /></div>
        <div className="foot"><div><Name product={product} /><Price product={product} /><Rate product={product} /></div><Quick product={product} /></div>
    </article>
)

export default shopTheme({
    theme: 'haven',
    fonts: { '--display': newsreader.style.fontFamily, '--text': instrument.style.fontFamily },
    blocks: { nav: Nav, hero: Hero, products: Products, categories: Categories, fresh: Fresh, promo: Promo, deals: OnOffer, promises: Promises, reviews: Reviews, footer: Footer },
    Card,
})
