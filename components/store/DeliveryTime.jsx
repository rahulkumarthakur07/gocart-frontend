import { useState } from "react"
import { deliveryEstimates } from "@/lib/delivery"

const CUSTOM = 'custom'

// How long delivery takes: one of the usual answers, or a text of the store's own.
const DeliveryTime = ({ value, onChange, className }) => {
    // Kept apart from the value: "Custom" starts empty.
    const [writing, setWriting] = useState(false)
    const custom = writing || Boolean(value && !deliveryEstimates.includes(value))

    const choose = (e) => {
        const chosen = e.target.value
        setWriting(chosen === CUSTOM)
        onChange(chosen === CUSTOM ? '' : chosen)
    }

    return (
        <div>
            <label className="block">Estimated delivery time
                <select value={custom ? CUSTOM : value} onChange={choose} className={className}>
                    <option value="">Not set</option>
                    {deliveryEstimates.map((text) => <option key={text} value={text}>{text}</option>)}
                    <option value={CUSTOM}>Custom</option>
                </select>
            </label>
            {custom && <input value={value} onChange={(e) => { setWriting(true); onChange(e.target.value) }} maxLength={60} aria-label="Your own delivery time" placeholder="Within 3 days in Kathmandu" className={className} />}
            <span className="mt-1 block text-xs text-slate-400">Shoppers see it on your products, in the cart and with their order.</span>
        </div>
    )
}

export default DeliveryTime
