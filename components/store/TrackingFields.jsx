'use client'
import { drawerField } from "@/components/dashboard/Drawer"
import { useLoaded } from "@/lib/loaded"

const NAMES = ['courier', 'trackingNumber', 'trackingUrl']
export const trackingOf = (order) => Object.fromEntries(NAMES.map((name) => [name, order[name] ?? '']))
export const trackingChanged = (order, tracking) => NAMES.some((name) => tracking[name].trim() !== (order[name] ?? ''))

// Shoppers see these with their order. All optional: some shops deliver themselves.
const TrackingFields = ({ value, onChange, disabled }) => {
    // The couriers the store has turned on, to choose from. Any other can be typed in.
    const { data } = useLoaded('/api/vendor/couriers')
    const input = (name, label, props) => (
        <label className="block">{label}
            <input value={value[name]} onChange={(e) => onChange({ ...value, [name]: e.target.value })} disabled={disabled} className={drawerField} {...props} />
        </label>
    )
    return (
        <section className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="font-medium text-slate-800">Tracking</h3>
            <p className="mt-0.5 text-xs text-slate-400">Optional. The customer sees this with the order.</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {input('courier', 'Courier', { maxLength: 80, list: 'couriers' })}
                <datalist id="couriers">{data?.couriers.map(({ key, name }) => <option key={key} value={name} />)}</datalist>
                {input('trackingNumber', 'Tracking number', { maxLength: 80 })}
                <div className="sm:col-span-2">{input('trackingUrl', 'Tracking link', { type: 'url', maxLength: 500, placeholder: 'https://' })}</div>
            </div>
        </section>
    )
}

export default TrackingFields
