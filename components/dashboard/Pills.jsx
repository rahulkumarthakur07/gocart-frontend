'use client'

export const pillLook = (active) => `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition ${active ? 'bg-green-50 font-medium text-green-800' : 'text-slate-600 hover:bg-slate-100'}`

// One choice out of a few, all in view. options: [{ label, value, count }].
const Pills = ({ label, options, value, onChange, className = '' }) => (
    <div role="group" aria-label={label} className={`no-scrollbar flex gap-1 overflow-x-auto ${className}`}>
        {options.map((option) => {
            const active = option.value === value
            return (
                <button key={option.value} type="button" aria-pressed={active} onClick={() => onChange(option.value)} className={pillLook(active)}>
                    {option.label}
                    {option.count !== undefined && <span className={`text-xs tabular-nums ${active ? 'text-green-700' : 'text-slate-400'}`}>{option.count.toLocaleString()}</span>}
                </button>
            )
        })}
    </div>
)

export default Pills
