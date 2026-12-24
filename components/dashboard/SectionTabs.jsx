'use client'
import Link from "@/components/Link"

export const Count = ({ value, className = '' }) => value > 0 && (
    <span className={`inline-flex min-w-5 justify-center rounded-full bg-green-700 px-1.5 text-xs font-medium leading-5 text-white ${className}`}>{value > 99 ? '99+' : value}</span>
)

// The pages that share one item of the menu. tabs: [{ name, href, count }].
const SectionTabs = ({ label, tabs, isActive, className = '' }) => (
    <nav aria-label={label} className={`no-scrollbar flex gap-5 overflow-x-auto border-b border-slate-200 text-sm ${className}`}>
        {tabs.map((tab) => {
            const active = isActive(tab)
            return (
                <Link
                    key={tab.href}
                    href={tab.href}
                    aria-current={active ? 'page' : undefined}
                    className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 pb-2.5 pt-1 transition ${active ? 'border-green-700 font-medium text-green-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                    {tab.name} <Count value={tab.count} />
                </Link>
            )
        })}
    </nav>
)

export default SectionTabs
