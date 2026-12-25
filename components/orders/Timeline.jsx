import { CheckIcon, XIcon } from "lucide-react"
import { FLOW, statusText } from "@/lib/order-status"

const when = (date) => new Date(date).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

// The way of one store's order. A step the store skipped has no time, and counts as done.
const Timeline = ({ order: { status, events } }) => {
    const timeOf = (step) => events.findLast((event) => event.status === step)?.createdAt
    const cancelled = status === 'CANCELLED'
    const steps = cancelled ? [...FLOW.filter((step) => timeOf(step)), 'CANCELLED'] : FLOW
    const at = steps.indexOf(status)

    return (
        <ol aria-label="Progress" className="text-sm">
            {steps.map((step, index) => {
                const done = index <= at
                const last = index === steps.length - 1
                return (
                    <li key={step} aria-current={index === at ? 'step' : undefined} className={`relative flex gap-3 ${last ? '' : 'pb-4'}`}>
                        {!last && <span aria-hidden className={`absolute bottom-0 left-2.5 top-5 w-px ${index < at ? 'bg-green-600' : 'bg-slate-200'}`} />}
                        <span aria-hidden className={`z-1 flex size-5 shrink-0 items-center justify-center rounded-full ${step === 'CANCELLED' ? 'bg-red-500 text-white' : done ? 'bg-green-600 text-white' : 'border border-slate-300 bg-white'}`}>
                            {step === 'CANCELLED' ? <XIcon size={12} strokeWidth={3} /> : done && <CheckIcon size={12} strokeWidth={3} />}
                        </span>
                        <span className={`flex flex-1 flex-wrap justify-between gap-x-3 leading-5 ${index === at ? 'font-medium text-slate-800' : done ? 'text-slate-600' : 'text-slate-400'}`}>
                            {statusText[step]}
                            {timeOf(step) && <time dateTime={timeOf(step)} className="text-xs font-normal leading-5 text-slate-400">{when(timeOf(step))}</time>}
                        </span>
                    </li>
                )
            })}
        </ol>
    )
}

export default Timeline
