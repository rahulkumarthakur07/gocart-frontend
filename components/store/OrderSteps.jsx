import { CheckIcon } from "lucide-react"

export const FLOW = ['ORDER_PLACED', 'PROCESSING', 'SHIPPED', 'DELIVERED']
const names = ['Placed', 'Processing', 'Shipped', 'Delivered']

// How far an order is. Not for cancelled ones.
const OrderSteps = ({ status }) => {
    const at = FLOW.indexOf(status)
    return (
        <ol aria-label="Progress" className="mt-4 grid grid-cols-4 text-center text-xs">
            {names.map((name, index) => {
                const done = index <= at
                return (
                    <li key={name} aria-current={index === at ? 'step' : undefined} className={`relative flex flex-col items-center gap-1.5 ${index === at ? 'font-medium text-slate-800' : ''}`}>
                        {index > 0 && <span className={`absolute right-1/2 top-3 h-0.5 w-full ${done ? 'bg-green-700' : 'bg-slate-200'}`} />}
                        <span className={`relative z-10 flex size-6 items-center justify-center rounded-full ${done ? 'bg-green-700 text-white' : 'border-2 border-slate-200 bg-white'}`}>{done && <CheckIcon size={14} />}</span>
                        {name}
                    </li>
                )
            })}
        </ol>
    )
}

export default OrderSteps
