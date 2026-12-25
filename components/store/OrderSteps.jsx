import { FLOW, shortStatus } from "@/lib/order-status"

// How far an order is. Not for cancelled ones.
const OrderSteps = ({ status }) => {
    const at = FLOW.indexOf(status)
    return (
        <div className="mt-1 px-5 pb-5 text-sm">
            <div role="img" aria-label={`Step ${at + 1} of ${FLOW.length}: ${shortStatus[status]}`} className="grid grid-cols-7 gap-1">
                {FLOW.map((step, index) => <span key={step} title={shortStatus[step]} className={`h-1.5 rounded-[3px] ${index <= at ? 'bg-green-600' : 'bg-slate-200'}`} />)}
            </div>
            <p className="mt-2.5 flex justify-between gap-3 text-slate-500"><span className="font-medium text-green-800">{shortStatus[status]}</span>{at < FLOW.length - 1 && <span>Then: {shortStatus[FLOW[at + 1]]}</span>}</p>
        </div>
    )
}

export default OrderSteps
