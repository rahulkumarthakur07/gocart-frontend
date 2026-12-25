'use client'
import { createContext, useContext, useEffect, useState } from "react"
import Image from "next/image"
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, BanknoteIcon, CheckIcon, ImagePlusIcon, PackageIcon, PlusIcon, RotateCcwIcon, SearchIcon, ShoppingBagIcon, TruckIcon, UserRoundIcon } from "lucide-react"
import AccountLink from "@/components/account/AccountLink"
import { useDispatch, useSelector } from "react-redux"
import Link from "@/components/Link"
import ViewLocation from "@/components/ViewLocation"
import { addToCart } from "@/lib/features/cart/cartSlice"
import { imageUrl, thumbUrl } from "@/lib/images"
import { formatMoney, offerLabel } from "@/lib/money"
import { promoOf } from "@/lib/shop-values"
import { pickedProducts, storeCategories, storeValue, topProducts } from "@/lib/site"
import { EditContext, Text, useSelect } from "../parts"
import { Field, Go, Product, Paged as ThemePaged, Stars as ThemeStars, averageOf, menu, storeReviews, useSignUp, useSite } from "../theme"

// The pieces the themes in this folder are made of. They have the same markup, and shops.css draws them in each theme's own colors and shapes.

// { theme, Card, FilterSide }: what the pages take from the theme they are shown in.
export const Shop = createContext(null)

export const day = (date) => new Date(date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })
export const count = (number, one, many = `${one}s`) => `${number} ${number === 1 ? one : many}`
export const starred = (value) => value.split(/\*([^*]+)\*/).map((part, index) => index % 2 ? <em key={index}>{part}</em> : part)

// ---- Store, menu and cart

export const Logo = () => {
    const { store, page, view } = useSite()
    const Name = view.name !== 'home' || page.sections.some(({ type }) => type.endsWith('-hero')) ? 'span' : 'h1'
    return (
        <Go to={{ name: 'home' }} className="logo">
            {store.logo && <Image src={thumbUrl(store.logo)} alt="" width={80} height={80} />}
            <Name>{store.name}</Name>
        </Go>
    )
}

export const Links = () => {
    const { view } = useSite()
    return menu.map(([name, label]) => <Go key={name} to={{ name }} aria-current={view.name === name ? 'page' : undefined}>{label}</Go>)
}

// The account of the shopper, one for all stores.
export const Account = ({ size = 22, children, ...props }) => {
    const { live } = useSite()
    return <AccountLink live={live} {...props}><UserRoundIcon size={size} strokeWidth={1.8} />{children}</AccountLink>
}

// Account, orders and cart, and the way to the search for a menu that has no search field.
export const Acts = ({ search = true, orders = true }) => (
    <div className="acts">
        {search && <Go to={{ name: 'products' }} aria-label="Search"><SearchIcon size={22} strokeWidth={1.8} /></Go>}
        {orders && <Link href="/orders" aria-label="My orders"><PackageIcon size={22} strokeWidth={1.8} /></Link>}
        <Account />
        <Go to={{ name: 'cart' }} aria-label="Cart"><ShoppingBagIcon size={22} strokeWidth={1.8} /><InCart /></Go>
    </div>
)

export const MenuBar = (props) => <div className="wrap head-bar"><Logo /><nav aria-label="Main"><Links /></nav><Acts {...props} /></div>

// The number in the cart. A preview has none.
export const InCart = () => {
    const { live } = useSite()
    const total = useSelector((state) => state.cart.total)
    return live && total > 0 ? <b className="number">{total}</b> : null
}

export const SearchBox = () => {
    const { view, go } = useSite()
    const edit = useContext(EditContext)
    const q = view.name === 'products' ? view.params.q || '' : ''
    const submit = (event) => {
        event.preventDefault()
        if (!edit) go({ name: 'products', params: { q: new FormData(event.currentTarget).get('q').trim() } })
    }
    return (
        <form role="search" onSubmit={submit} className="search">
            <SearchIcon size={20} />
            <input key={q} type="search" name="q" defaultValue={q} aria-label="Search products" placeholder="Search products" className="field" />
        </form>
    )
}

// ---- Products

export const Stars = (props) => <ThemeStars on="star-on" off="star-off" {...props} />

export const Rate = ({ product }) => {
    const average = averageOf(product)
    return average > 0 && <span className="rate"><Stars value={average} size={15} /><small>{average.toFixed(1)} ({product.rating.length})</small></span>
}

export const Price = ({ product }) => (
    <span className="price">
        <b>{formatMoney(product.price, product.currency)}</b>
        {product.offer && <s>{formatMoney(product.basePrice, product.currency)}</s>}
    </span>
)

export const Badge = ({ product }) => !product.inStock ? <span className="badge out">Sold out</span>
    : product.offer ? <span className="badge">{offerLabel(product.offer, product.currency)}</span> : null

export const Shot = ({ product }) => (
    <Go to={{ name: 'product', id: product.id }} aria-hidden="true" tabIndex={-1} className={product.inStock ? 'inside' : 'inside faded'}>
        <Product src={product.images[0]} size={500} />
    </Go>
)

export const Name = ({ product }) => <h3><Go to={{ name: 'product', id: product.id }}>{product.name}</Go></h3>

function useAdd(product) {
    const { live } = useSite()
    const dispatch = useDispatch()
    const inCart = useSelector((state) => state.cart.cartItems[product.id]) || 0
    return {
        inCart: live ? inCart : 0,
        full: inCart >= product.quantity,
        add: () => live && dispatch(addToCart({ key: product.id })),
        // Colors and sizes are chosen on the product page.
        choose: product.variants.length > 0,
    }
}

// The small round or square button on a card.
export const Quick = ({ product, icon: Icon = PlusIcon }) => {
    const { inCart, full, add, choose } = useAdd(product)
    if (!product.inStock || choose) return <Go to={{ name: 'product', id: product.id }} aria-label={`See ${product.name}`} className="quick"><ArrowUpRightIcon size={20} /></Go>
    return (
        <button type="button" onClick={add} disabled={full} aria-label={inCart ? `${product.name}: ${inCart} in cart, add one more` : `Add ${product.name} to cart`} className="quick">
            {inCart ? <><CheckIcon size={14} />{inCart}</> : <Icon size={20} />}
        </button>
    )
}

export const AddButton = ({ product, children = 'Add to cart' }) => {
    const { inCart, full, add, choose } = useAdd(product)
    if (!product.inStock) return <Go to={{ name: 'product', id: product.id }} className="btn quiet">Sold out</Go>
    if (choose) return <Go to={{ name: 'product', id: product.id }} className="btn">Choose</Go>
    return <button type="button" onClick={add} disabled={full} aria-label={`Add ${product.name} to cart`} className="btn">{inCart ? `${inCart} in cart` : children}</button>
}

// Pictures in a row for a finger, or with the two arrows.
export const Cards = ({ products }) => {
    const { Card } = useContext(Shop)
    return <div className="items">{products.map((product, index) => <Card key={product.id} product={product} index={index} />)}</div>
}

export const Paged = (props) => <ThemePaged look={{ nav: 'pages', button: 'turn', on: 'on', off: '' }} {...props} />

export const Empty = ({ children }) => <div className="empty">{children}</div>

// What the editor says where shoppers see nothing.
export const Note = ({ children }) => useContext(EditContext) && <p className="wrap note-edit">{children}</p>

// ---- Pictures

// A picture of the vendor's own fills its place. That of a product stands inside it.
export const Art = ({ section, name = 'image', src, cover, priority, alt = '' }) => {
    const select = useSelect(section, name)
    const chosen = section.props[name]
    const shown = imageUrl(chosen || src)
    if (!shown) return select ? <span role="button" tabIndex={0} onClick={select} className="add-image"><ImagePlusIcon size={18} /> Add an image</span> : null
    return <Image src={shown} alt={alt} width={1200} height={1200} priority={priority} onClick={select || undefined} className={chosen || cover ? 'fills' : 'stands'} />
}

export const CategoryPicture = ({ category }) => category.image && <Image src={category.cover ? imageUrl(category.image) : thumbUrl(category.image)} alt="" width={500} height={500} className={category.cover ? 'fills' : 'stands'} />

// A button of the page: its label is the vendor's, and without one there is none.
export const Button = ({ section, name = 'button', to, className = 'btn', children }) => {
    const edit = useContext(EditContext)
    const select = useSelect(section, name)
    const label = section.props[name]
    if (!label && !edit) return null
    return <Go to={to} onClick={select || undefined} className={className}>{label ? <span>{label}</span> : <span className="unset">Button</span>}{children}</Go>
}

export const Title = ({ section, name = 'heading', as = 'h2', ...props }) => <Field as={as} section={section} name={name} placeholder="Heading" render={starred} {...props} />

// ---- Sections

export const useProducts = (section, size = 8) => {
    const { store, page } = useSite()
    const picked = pickedProducts(store, section.props.products)
    if (picked.length) return picked
    // Products on offer have a section of their own on some pages, so they are not shown twice.
    const others = page.sections.some(({ type }) => type.endsWith('-deals')) ? store.products.filter(({ offer }) => !offer) : []
    return topProducts(others.length < 4 ? store.products : others).slice(0, size)
}

export const SeeAll = ({ name = 'products', to = { name }, children = 'See all' }) => <Go to={to} className="see-all">{children} <ArrowRightIcon size={20} /></Go>

export const Products = ({ section }) => {
    const { store } = useSite()
    const select = useSelect(section, 'products')
    const products = useProducts(section)
    if (!store.products.length) return <div className="wrap part"><Title section={section} /><Empty>New products are on their way.</Empty></div>
    return (
        <div className="wrap part">
            <div className="see"><Title section={section} />{store.products.length > products.length && <SeeAll>{`See all ${store.products.length}`}</SeeAll>}</div>
            <PickNote section={section} select={select} />
            <Cards products={products} />
        </div>
    )
}

const newest = (products) => [...products].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

// The products with buttons above them that change which ones are shown. by: 'category' has one
// for each of the largest categories, 'kind' has popular, new and on offer.
export const Tabs = ({ section, by, size = 8, label = 'Show', children }) => {
    const { store } = useSite()
    const [open, setOpen] = useState('')
    const select = useSelect(section, 'products')
    const best = useProducts(section, size)
    const lists = by === 'kind'
        ? { Popular: best, New: newest(store.products).slice(0, size), 'On offer': topProducts(store.products).filter(({ offer }) => offer).slice(0, size) }
        : { All: best, ...Object.fromEntries(storeCategories(store).slice(0, 5).map(({ name }) => [name, topProducts(store.products).filter(({ category }) => category === name).slice(0, size)])) }
    const names = Object.keys(lists).filter((name) => lists[name].length)
    const shown = names.includes(open) ? open : names[0]
    const tabs = names.length > 2 && <div role="group" aria-label={label} className="chips">{names.map((name) => <button key={name} type="button" aria-pressed={name === shown} onClick={() => setOpen(name)}>{name}</button>)}</div>
    if (!store.products.length) return children(null, <Empty>New products are on their way.</Empty>)
    return children(tabs, <><PickNote section={section} select={select} /><Cards products={lists[shown]} /></>, lists[shown])
}

// The newest products. A small store shows all of its products in the list above already.
export const useFresh = (size = 8) => {
    const { store } = useSite()
    return store.products.length < 5 ? [] : newest(store.products).slice(0, size)
}
export const NoFresh = () => <Note>Your newest products show here once you have five or more.</Note>
export const Fresh = ({ section, size = 4 }) => {
    const products = useFresh(size)
    if (!products.length) return <NoFresh />
    return (
        <div className="wrap part">
            <div className="see"><Title section={section} /><SeeAll to={{ name: 'products', params: { sort: 'new' } }} /></div>
            <Cards products={products} />
        </div>
    )
}

// ---- Offers

export const useDeals = (size = 8) => topProducts(useSite().store.products).filter(({ offer, inStock }) => offer && inStock).slice(0, size)
export const NoDeals = () => <Note>Products on offer show here while an offer is running.</Note>

// The time until the first of these offers ends. It is not known on the server, so it starts empty.
export const TimeLeft = ({ products }) => {
    const ends = products.map(({ offer }) => new Date(offer.endsAt).getTime())
    const end = Math.min(...ends)
    const [now, setNow] = useState(null)
    useEffect(() => {
        const tick = () => setNow(Date.now())
        tick()
        const timer = setInterval(tick, 1000)
        return () => clearInterval(timer)
    }, [])
    const left = now === null ? null : Math.max(0, Math.floor((end - now) / 1000))
    const parts = [['days', 86400, 1e9], ['hours', 3600, 24], ['min', 60, 60], ['sec', 1, 60]]
    return (
        <div className="timer">
            <span>{ends.every((value) => value === end) ? 'Ends in' : 'The first ends in'}</span>
            {/* Only the date is read out, not every second. */}
            <span className="sr-only">{day(end)}</span>
            {parts.map(([name, size, most]) => <span key={name} aria-hidden="true" className="time"><b>{left === null ? '--' : String(Math.floor(left / size) % most).padStart(2, '0')}</b>{name}</span>)}
        </div>
    )
}

export const Deals = ({ section, size }) => {
    const products = useDeals(size)
    if (!products.length) return <NoDeals />
    return (
        <div className="wrap part">
            <div className="see"><Title section={section} /><TimeLeft products={products} /></div>
            <Field section={section} name="text" className="lead" placeholder="Text" />
            <Cards products={products} />
        </div>
    )
}

// A picture with words on it: the running offer, a category or what the vendor wrote.
export const Tile = ({ section, number, className = '', children }) => {
    const { store } = useSite()
    const bare = useBare(section, `heading${number}`, `image${number}`)
    if (bare) return null
    const { image, cover, to } = promoOf(store, number, section.type !== 'arena-promo')
    return (
        <Go to={section.props[`heading${number}`] ? { name: 'products' } : to} className={`tile photo n${number} ${section.props[`image${number}`] || cover ? 'full' : ''} ${className}`}>
            <span className="art"><Art section={section} name={`image${number}`} src={image} cover={cover} /></span>
            <span className="words"><Title section={section} as="b" name={`heading${number}`} /><Field as="span" section={section} name={`text${number}`} placeholder="Text" />{children}</span>
        </Go>
    )
}

export const Tiles = ({ section, size, children }) => <div className="tiles" data-size={size}>{Array.from({ length: size }, (_, index) => <Tile key={index} section={section} number={index + 1}>{children}</Tile>)}</div>

// { image, cover, to } of a banner.
export const useBanner = (section) => {
    const { store } = useSite()
    const { image, cover, to } = promoOf(store, 1)
    return { image, cover, to: section.props.heading ? { name: 'products' } : to, full: Boolean(section.props.image || cover) }
}

export const PickNote = ({ section, select }) => select && !section.props.products?.length && <button type="button" onClick={select} className="pick">Pick the products yourself. These are your best ones.</button>

export const icons = [BanknoteIcon, TruckIcon, RotateCcwIcon]
export const PromiseList = ({ section }) => {
    const { store } = useSite()
    const edit = useContext(EditContext)
    // What the store has stands in for a promise only while the vendor has not named one.
    const items = [1, 2, 3].map((number) => ({ number, written: section.props[`title${number}`] }))
        .filter(({ number, written }) => written || edit || number === 2 || (number === 3 && store.returnDays))
    return (
        <ul className="promises" data-count={items.length}>
            {items.map(({ number, written }) => {
                const Icon = icons[number - 1]
                return (
                    <li key={number}>
                        <Icon size={28} strokeWidth={1.6} />
                        <div>
                            <Field as="b" section={section} name={`title${number}`} placeholder={`Promise ${number}`} />
                            {written ? <Text as="span" section={section} name={`text${number}`} placeholder="Text" /> : <Field as="span" section={section} name={`text${number}`} placeholder="Text" />}
                        </div>
                    </li>
                )
            })}
        </ul>
    )
}
export const Promises = ({ section }) => <div className="wrap part"><PromiseList section={section} /></div>

export const Review = ({ review, product, full }) => (
    <figure className="review">
        <Stars value={review.rating} size={16} />
        {review.review.trim() && <blockquote className={full ? '' : 'line-clamp-6'}>{review.review}</blockquote>}
        <figcaption>
            <b>{review.user.name}</b>
            <span>{new Date(review.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}{product && <>, bought <Go to={{ name: 'product', id: product.id }}>{product.name}</Go></>}</span>
        </figcaption>
        {full && review.reply && <p className="reply"><b>The store replied:</b> {review.reply}</p>}
    </figure>
)

export const Reviews = ({ section }) => {
    const { store } = useSite()
    const reviews = storeReviews(store).filter(({ review }) => review.review.trim()).slice(0, 6)
    if (!reviews.length) return <Note>Reviews show here once customers write them.</Note>
    return (
        <div className="wrap part">
            <div className="see"><Title section={section} />{store.rating.count > reviews.length && <SeeAll name="reviews">{`All ${store.rating.count}`}</SeeAll>}</div>
            <div className="reviews home-reviews" data-count={reviews.length}>{reviews.map(({ review, product }) => <Review key={review.id} review={review} product={product} />)}</div>
        </div>
    )
}

export const useCategories = (size) => storeCategories(useSite().store).slice(0, size)
export const toCategory = ({ name }) => ({ name: 'products', params: { category: name } })
export const NoCategories = () => <Note>Your categories show here once you have products.</Note>

// Whether shoppers would see nothing here: not one of the fields has a value. The editor shows
// the empty fields.
export const useBare = (section, ...names) => {
    const { store } = useSite()
    return !useContext(EditContext) && !names.some((name) => section.props[name] || storeValue(store, section.type, name))
}

// ---- Footer

export const SignUp = ({ section }) => {
    const select = useSelect(section, 'button')
    const { submit, sending, done, error } = useSignUp()
    return (
        <div className="sign-up">
            <Title section={section} as="h2" />
            <Field section={section} name="text" placeholder="Text" />
            <form onSubmit={submit}>
                <input type="email" name="email" required maxLength={200} autoComplete="email" aria-label="Email address" placeholder="Your email address" className="field" />
                <button disabled={sending} onClick={select || undefined} className="btn">{section.props.button || 'Sign up'}</button>
            </form>
            <p role="status">{done ? 'Thanks, you are on the list.' : error}</p>
        </div>
    )
}

export const Contact = () => {
    const { store } = useSite()
    return (
        <address>
            <span>{store.address}</span>
            <a href={`mailto:${store.email}`}>{store.email}</a>
            <a href={`tel:${store.contact}`}>{store.contact}</a>
            {store.location && <ViewLocation store={store} className="place" />}
        </address>
    )
}

export const About = () => {
    const { store } = useSite()
    return <div className="about"><p className="store-name">{store.name}</p>{store.description && <p className="line-clamp-4">{store.description}</p>}</div>
}

export const FooterLinks = () => <nav aria-label="Pages"><Links /><Link href="/orders">My orders</Link></nav>

// Type as large as its place allows: the longer the longest word, the smaller. `wide` is the
// width of a letter, as a part of its height.
export const fitWord = (text, most, wide = .5, room = 90) => {
    const letters = Math.max(...text.replaceAll('*', '').split(/\s+/).map((word) => [...word].length), 4)
    return { fontSize: `min(calc(${(room / letters).toFixed(2)}vw / var(--wide, ${wide})), ${most}px)` }
}
// The same for a line that must not wrap.
export const fitLine = (text, most, wide, room) => fitWord(text.replace(/\s+/g, '_'), most, wide, room)

// Pictures or cards in one row that moves sideways: with a finger, or with the two arrows.
export const Slide = ({ head, children, label = 'products' }) => {
    const { ref, back, next } = useSlider()
    return (
        <>
            <div className="see">{head}<div className="arrows"><button type="button" onClick={back} aria-label={`Back in ${label}`}><ArrowLeftIcon size={20} /></button><button type="button" onClick={next} aria-label={`More ${label}`}><ArrowRightIcon size={20} /></button></div></div>
            <div ref={ref} className="slide">{children}</div>
        </>
    )
}

// Moves a row of cards by one screen.
export function useSlider() {
    const [row, setRow] = useState(null)
    const move = (by) => row?.scrollBy({ left: by * row.clientWidth * 0.8, behavior: 'smooth' })
    return { ref: setRow, back: () => move(-1), next: () => move(1) }
}
