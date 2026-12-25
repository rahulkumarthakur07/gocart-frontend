'use client'
import { Anek_Devanagari } from "next/font/google"
import { ArrowRightIcon } from "lucide-react"
import { pictured } from "@/lib/shop-values"
import { Field, Go, storeReviews, useSite } from "../theme"
import { About, AddButton, Art, Badge, Button, CategoryPicture, Contact, FooterLinks, MenuBar, Name, NoCategories, NoDeals, Note, Price, PromiseList, SeeAll, Shot, SignUp, Slide, Stars, Tabs, Tiles, TimeLeft, Title, toCategory, useBanner, useBare, useCategories, useDeals } from "./kit"
import shopTheme from "./ShopSite"
import "./diya.css"

// Diya: golden light, deep red and the scalloped edge of a festive cloth.

const anek = Anek_Devanagari({ subsets: ["latin", "latin-ext", "devanagari"], preload: false })

const Nav = ({ section }) => <header className="dy-top"><div className="mini"><Field section={section} name="text" className="wrap" placeholder="Line at the top" /></div><MenuBar /></header>

// A flower of petals, like those drawn on the floor for a festival.
const Mandala = ({ className }) => (
    <svg aria-hidden="true" viewBox="-100 -100 200 200" className={`mandala ${className}`}>
        {[[16, 62, 13], [12, 84, 9], [8, 36, 9]].map(([petals, reach, size]) => Array.from({ length: petals }, (_, index) => <ellipse key={`${reach}-${index}`} cx="0" cy={-reach} rx={size} ry={size * 1.5} transform={`rotate(${360 / petals * index})`} />))}
        <circle r="22" /><circle r="10" />
    </svg>
)

const Hero = ({ section }) => {
    const { store } = useSite()
    const bare = useBare(section, 'image')
    return (
        <div className={`dy-hero photo ${section.props.image ? 'own' : ''} ${bare ? 'bare' : ''}`}>
            <Mandala className="m1" />
            <div className="wrap">
                <div>
                    <Title section={section} as="h1" fallback={store.name} />
                    <Field section={section} name="text" placeholder="Text" className="line-clamp-4" />
                    <Button section={section} to={{ name: 'products' }}><ArrowRightIcon size={18} /></Button>
                </div>
                {!bare && <div className="art"><Art section={section} src={pictured(store)?.images[0]} priority /></div>}
            </div>
        </div>
    )
}

const Categories = ({ section }) => {
    const categories = useCategories(6)
    if (!categories.length) return <NoCategories />
    return (
        <div className="wrap part">
            <Title section={section} />
            <div className="squares">{categories.map((category) => <Go key={category.name} to={toCategory(category)}><i><CategoryPicture category={category} /></i><b>{category.name}</b></Go>)}</div>
        </div>
    )
}

const Deals = ({ section }) => {
    const products = useDeals(8)
    if (!products.length) return <NoDeals />
    return (
        <div className="wrap part">
            <Slide label="deals" head={<div className="dy-head"><Title section={section} /><TimeLeft products={products} /></div>}>{products.map((product) => <Card key={product.id} product={product} />)}</Slide>
            <Field section={section} name="text" className="lead" placeholder="Text" />
        </div>
    )
}

const Promo = ({ section }) => {
    const bare = useBare(section, 'heading1', 'image1')
    if (bare) return null
    return <div className="wrap part"><Title section={section} /><Tiles section={section} size={4} /></div>
}

const Banner = ({ section }) => {
    const { image, cover, to, full } = useBanner(section)
    const bare = useBare(section, 'heading', 'image')
    if (bare) return null
    return (
        <div className="dy-banner">
            <Mandala className="m1" /><Mandala className="m2" />
            <div className="wrap">
                <Title section={section} /><Field section={section} name="text" placeholder="Text" />
                <Go to={to} aria-hidden="true" tabIndex={-1} className={`stage ${full ? 'full' : ''}`}><Art section={section} src={image} cover={cover} /></Go>
                <Button section={section} to={to}><ArrowRightIcon size={18} /></Button>
            </div>
        </div>
    )
}

const Products = ({ section }) => (
    <div className="wrap part"><div className="see"><Title section={section} />{useSite().store.products.length > 0 && <SeeAll />}</div><Tabs section={section} by="category" size={6} label="Categories">{(tabs, cards) => <>{tabs}{cards}</>}</Tabs></div>
)

// The best review large, beside a picture of what was bought.
const Reviews = ({ section }) => {
    const { store } = useSite()
    const reviews = storeReviews(store).filter(({ review }) => review.review.trim()).slice(0, 5)
    if (!reviews.length) return <Note>Reviews show here once customers write them.</Note>
    return (
        <div className="dy-words"><div className="wrap">
            <Slide label="reviews" head={<Title section={section} />}>
                {reviews.map(({ review, product }) => (
                    <figure key={review.id}>
                        <div><Stars value={review.rating} size={18} /><blockquote className="line-clamp-6">{review.review}</blockquote><figcaption><b>{review.user.name}</b> bought <Go to={{ name: 'product', id: product.id }}>{product.name}</Go></figcaption></div>
                        {product.images[0] && <div className="photo"><Shot product={product} /></div>}
                    </figure>
                ))}
            </Slide>
        </div></div>
    )
}

const Promises = ({ section }) => <div className="wrap part dy-facts"><PromiseList section={section} /></div>

const Footer = ({ section }) => <footer className="dy-foot"><div className="wrap"><About /><FooterLinks /><Contact /><SignUp section={section} /></div></footer>

const Card = ({ product }) => (
    <article className="card">
        <div className="view"><Shot product={product} /><Badge product={product} /></div>
        <Name product={product} /><Price product={product} /><AddButton product={product} />
    </article>
)

export default shopTheme({
    theme: 'diya',
    fonts: { '--display': anek.style.fontFamily, '--text': anek.style.fontFamily },
    blocks: { nav: Nav, hero: Hero, categories: Categories, deals: Deals, promo: Promo, banner: Banner, products: Products, reviews: Reviews, promises: Promises, footer: Footer },
    Card,
})
