import Avatar from "@/components/Avatar"
import Link from "@/components/Link"
import { estimateText } from "@/lib/delivery"
import { formatMoney } from "@/lib/money"

// The parts of a cart that show which store an item comes from. They take the color of the text
// around them, so they fit the marketplace and every store design.

export const MultiStoreNote = ({ count, className = '' }) => count > 1 && (
    <p role="note" className={`rounded-lg border border-current/15 px-4 py-3 text-sm ${className}`}>
        Your order contains products from multiple stores. Each store will receive and process its own portion of your order, so deliveries may arrive separately.
    </p>
)

export const StoreHead = ({ store, className = '' }) => (
    <div className={`flex items-center gap-3 ${className}`}>
        <Avatar src={store.logo} name={store.name} size={36} />
        <div className="min-w-0">
            <Link href={`/b/${store.username}`} className="block truncate font-medium hover:underline">{store.name}</Link>
            <p className="text-xs opacity-70">Estimated delivery: {estimateText(store)}</p>
        </div>
    </div>
)

const Row = ({ label, value, strong }) => <p className={`flex justify-between gap-6 ${strong ? 'font-medium' : 'opacity-75'}`}><span>{label}</span><span>{value}</span></p>

// sums is one entry of quote.stores. Nothing for a store of which nothing can be ordered.
export const StoreSums = ({ sums, className = '' }) => sums && (
    <div className={`space-y-1 text-sm ${className}`}>
        <Row label="Subtotal" value={formatMoney(sums.subtotal, sums.currency)} />
        {sums.offerDiscount > 0 && <Row label="Offers" value={`-${formatMoney(sums.offerDiscount, sums.currency)}`} />}
        {sums.couponDiscount > 0 && <Row label="Coupon" value={`-${formatMoney(sums.couponDiscount, sums.currency)}`} />}
        <Row label="Delivery" value={sums.deliveryFee > 0 ? formatMoney(sums.deliveryFee, sums.currency) : 'Free'} />
        <Row strong label="Store total" value={formatMoney(sums.total, sums.currency)} />
    </div>
)
