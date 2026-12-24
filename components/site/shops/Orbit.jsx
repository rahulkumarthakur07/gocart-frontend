'use client'
import { Inter_Tight, Krona_One } from "next/font/google"
import { pictured } from "@/lib/shop-values"
import { Field, Go, useField, useSite } from "../theme"
import { Acts, Art, Badge, Button, Cards, Contact, Empty, FooterLinks, Links, Logo, Name, PickNote, Price, Promises, Reviews, SeeAll, Shot, SignUp, Title, fitLine, fitWord, toCategory, useBare, useCategories, useProducts } from "./kit"
import { useSelect } from "../parts"
import shopTheme from "./ShopSite"
import "./orbit.css"

// Orbit: very wide letters, and pictures in soft gray shapes.

const krona = Krona_One({ subsets: ["latin", "latin-ext"], weight: "400", preload: false })
const inter = Inter_Tight({ subsets: ["latin", "latin-ext"], preload: false })

const Nav = () => <header className="or-top"><div className="wrap"><Logo /><nav aria-label="Main"><Links /></nav><Acts /></div></header>

// Stripes made of the letters of the store's name. Only a decoration.
const Stripes = ({ name }) => <i className="stripes" aria-hidden="true">{[...name.repeat(6)].slice(0, 40).map((letter, index) => <i key={index} style={{ width: letter.codePointAt(0) % 5 + 1, marginRight: (letter.codePointAt(0) + index) % 4 + 1 }} />)}</i>

const Hero = ({ section }) => {
    const { store } = useSite()
    const heading = useField(section, 'heading') || store.name
    const categories = useCategories(2)
    const bare = useBare(section, 'image', 'image2', 'image3')
    const picture = (name, index, priority) => {
        const product = !section.props[name] && pictured(store, index)
        return <Go to={product ? { name: 'product', id: product.id } : { name: 'products' }} aria-label={product ? product.name : 'All products'} className={`photo ${name}`}><Art section={section} name={name} src={product && product.images[0]} priority={priority} /></Go>
    }
    const label = (number) => <Go to={!section.props[`title${number}`] && categories[number - 1] ? toCategory(categories[number - 1]) : { name: 'products' }} className={`label l${number}`}><Field as="span" section={section} name={`title${number}`} placeholder={`Label ${number}`} /></Go>
    return (
        <div className="wrap or-hero">
            <div style={fitWord(heading, 104, .93, 82)} className="giant"><Title section={section} as="h1" fallback={store.name} /></div>
            <div className={bare ? 'set bare' : 'set'}>
                <div className="say"><Stripes name={store.name} /><Field section={section} name="text" placeholder="Text" className="line-clamp-6" /></div>
                {!bare && <>
                    <div className="lead-shot">{picture('image', 0, true)}{label(1)}{label(2)}</div>
                    {picture('image2', 1)}
                    <Go to={{ name: 'offers' }} className="chip-tile"><b>Offers</b><span>See what costs less now</span><i aria-hidden="true">{[0, 1, 2, 3, 4].map((dot) => <i key={dot} />)}</i></Go>
                    {picture('image3', 2)}
                </>}
            </div>
        </div>
    )
}

const Story = ({ section }) => {
    const bare = useBare(section, 'text', 'image')
    const plain = useBare(section, 'image')
    const { store } = useSite()
    if (bare) return null
    return (
        <div className="wrap part or-story">
            <Title section={section} />
            <div className={plain ? 'plain' : ''}>{!plain && <div className="photo"><Art section={section} src={pictured(store, 5)?.images[0]} /></div>}<div><Field section={section} name="text" placeholder="Text" /><Button section={section} to={{ name: 'products' }} /></div></div>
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
        <div className="or-feature"><div className="wrap">
            <Title section={section} />
            <Go to={to} aria-hidden="true" tabIndex={-1} className="photo big"><Art section={section} src={pictured(store, 3)?.images[0]} /></Go>
            <div className="side"><Field section={section} name="text" placeholder="Text" /><Button section={section} to={to} /><div className="photo"><Art section={section} name="image2" src={pictured(store, 4)?.images[0]} /></div></div>
        </div></div>
    )
}

const Products = ({ section }) => {
    const { store } = useSite()
    const select = useSelect(section, 'products')
    const products = useProducts(section, 6)
    return (
        <div className="wrap part">
            <div className="see"><Title section={section} />{store.products.length > products.length && <SeeAll>{`See all ${store.products.length}`}</SeeAll>}</div>
            <PickNote section={section} select={select} />
            {products.length ? <Cards products={products} /> : <Empty>New products are on their way.</Empty>}
        </div>
    )
}

const Footer = ({ section }) => {
    const { store } = useSite()
    return (
        <footer className="or-foot">
            <div className="wrap"><SignUp section={section} /><Contact /><FooterLinks /></div>
            <div className="wrap giant" aria-hidden="true" style={fitLine(store.name, 210, .95, 90)}>{store.name}</div>
        </footer>
    )
}

const Card = ({ product }) => (
    <article className="card">
        <div className="view"><Shot product={product} /><Badge product={product} /></div>
        <Name product={product} /><div className="line1"><span>{product.category}</span><Price product={product} /></div>
    </article>
)

export default shopTheme({
    theme: 'orbit',
    fonts: { '--display': krona.style.fontFamily, '--text': inter.style.fontFamily },
    blocks: { nav: Nav, hero: Hero, story: Story, feature: Feature, products: Products, reviews: Reviews, promises: Promises, footer: Footer },
    Card,
})
