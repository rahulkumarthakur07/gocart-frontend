'use client'
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, Search, SlidersHorizontalIcon } from "lucide-react"
import { Children, cloneElement, isValidElement, useEffect, useRef, useState } from "react"
import Loading from "@/components/Loading"
import { useLocalList } from "@/lib/list"
import DashboardPagination from "./DashboardPagination"
import PageAction from "./PageAction"
import Pills from "./Pills"

const control = "rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 outline-none"
const nothing = []

// Names the cells of a row after their columns, for the cards on a phone (see .dash-table in
// globals.css). The first cell is the title of its card and needs no name.
const labelled = (row, columns) => !isValidElement(row) || row.type !== 'tr' ? row : cloneElement(row, {}, Children.toArray(row.props.children)
    .map((cell, index) => index && isValidElement(cell) ? cloneElement(cell, { 'data-label': columns[index]?.label, 'data-wide': columns[index]?.wide }) : cell))

// Asks for the search once someone stops typing.
const SearchBox = ({ value, onSearch }) => {
    const [text, setText] = useState(value)
    const sent = useRef(value)
    const search = useRef(onSearch)
    search.current = onSearch

    useEffect(() => {
        // Cleared, or changed by "back".
        if (value !== sent.current) {
            sent.current = value
            setText(value)
        }
    }, [value])

    useEffect(() => {
        if (text.trim() === sent.current) return
        const timer = setTimeout(() => {
            sent.current = text.trim()
            search.current(sent.current)
        }, 300)
        return () => clearTimeout(timer)
    }, [text])

    return (
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-400 ring-green-600 focus-within:bg-white focus-within:ring-2 sm:max-w-72">
            <Search size={16} />
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search" aria-label="Search this list" className="w-full min-w-0 bg-transparent text-slate-700 outline-none" />
        </label>
    )
}

// Records table used by the dashboard pages: count, filters, search, header, rows and pagination.
// list: one page from useList(), or items with searchText(item) for a short list that is all
// loaded already.
// columns: [{ label, className, sort, desc, wide }]. wide: takes the whole card on a phone. sort makes the header a button: the name the API
// knows, or for items a function that returns what to compare. desc: high to low comes first.
// filters: [{ name, label, options: [{ label, value }] }] for a select, where the label is the
// choice that shows everything, or [{ label: 'Date', dates: true }] for a from and to date. For
// items: { label, options: [{ label, test(item) }] } or { label, date(item) }.
// One select can be shown as pills above the table: { pills: 'All', counts: { value: number } },
// with the name of its first choice. counts are optional.
// action: the button of the page. It goes beside the title.
const TableCard = ({ list, items = nothing, noun, title, columns, searchText, renderRow, empty, action, filters = nothing }) => {
    const local = useLocalList(items, { searchText, filters, columns })
    const { data, fresh, failed, query, choose, size, resize } = list || local
    // A phone shows them after a press.
    const [filtersOpen, setFiltersOpen] = useState(false)

    if (!data) return failed ? <p className="py-20 text-center text-slate-400">{failed}</p> : <Loading />

    const isDate = (filter) => filter.dates || filter.date
    const names = filters.flatMap((filter) => isDate(filter) ? ['after', 'before'] : [filter.name || filter.label])
    const filtered = names.filter((name) => query[name]).length
    const pills = filters.find((filter) => filter.pills)
    const others = filters.filter((filter) => filter !== pills)

    const sortable = columns.filter((column) => column.sort).map((column) => ({ ...column, key: list ? column.sort : column.label }))
    const sorted = query.sort
    const sortBy = ({ key, desc }) => {
        const first = desc ? 'desc' : 'asc'
        choose({ sort: key, dir: sorted !== key ? first : query.dir === 'desc' ? 'asc' : 'desc' })
    }

    return (
        <div className="overflow-hidden rounded-xl bg-white border border-slate-100 text-slate-500">
            <PageAction>{action}</PageAction>
            {title && <h2 className="px-4 pt-4 font-medium text-slate-800">{title}</h2>}
            {pills && (
                <Pills
                    label={pills.label}
                    value={query[pills.name] || ''}
                    onChange={(value) => choose({ [pills.name]: value })}
                    options={[{ label: pills.pills, value: '' }, ...pills.options].map((option) => ({ ...option, count: pills.counts && (option.value ? pills.counts[option.value] || 0 : Object.values(pills.counts).reduce((sum, count) => sum + count, 0)) }))}
                    className="border-b border-slate-100 px-3 py-2"
                />
            )}
            <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3">
                <SearchBox value={query.q || ''} onSearch={(q) => choose({ q })} />
                {(others.length > 0 || sortable.length > 0) && (
                    <button type="button" onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} className={`inline-flex items-center gap-2 sm:hidden ${control}`}>
                        <SlidersHorizontalIcon size={16} /> Filters
                    </button>
                )}
                <div className={`flex flex-wrap items-center gap-3 max-sm:w-full ${filtersOpen ? '' : 'max-sm:hidden'}`}>
                    {others.map((filter) => isDate(filter) ? (
                        <div key={filter.label} className="flex flex-wrap items-center gap-2 text-sm">
                            {[['from', 'after'], ['to', 'before']].map(([end, name]) => (
                                <label key={end} className="flex items-center gap-2 capitalize">
                                    {end}
                                    <input type="date" aria-label={`${filter.label} ${end}`} value={query[name] || ''} onChange={(e) => choose({ [name]: e.target.value })} className={control} />
                                </label>
                            ))}
                        </div>
                    ) : (
                        <select key={filter.label} aria-label={filter.label} value={query[filter.name || filter.label] || ''} onChange={(e) => choose({ [filter.name || filter.label]: e.target.value })} className={`max-w-48 ${control}`}>
                            <option value="">{filter.label}</option>
                            {filter.options.map(({ label, value = label }) => <option key={value} value={value}>{label}</option>)}
                        </select>
                    ))}
                    {/* A phone hides some columns, and with them their sort buttons. */}
                    {sortable.length > 0 && (
                        <select aria-label="Sort by" value={sorted ? `${sorted}:${query.dir || 'asc'}` : ''} onChange={(e) => { const [sort, dir] = e.target.value.split(':'); choose({ sort, dir }) }} className={`max-w-48 lg:hidden ${control}`}>
                            {!sortable.some(({ key }) => key === sorted) && <option value={sorted ? `${sorted}:${query.dir || 'asc'}` : ''}>Sort by</option>}
                            {sortable.flatMap(({ key, label, desc }) => (desc ? ['desc', 'asc'] : ['asc', 'desc']).map((dir) => <option key={`${key}:${dir}`} value={`${key}:${dir}`}>{label} {dir === 'asc' ? '↑' : '↓'}</option>))}
                        </select>
                    )}
                </div>
                {filtered > 0 && <button type="button" onClick={() => choose(Object.fromEntries(names.map((name) => [name, ''])))} className="text-sm font-medium text-green-700 hover:underline">Clear</button>}
                <p className="ml-auto text-sm text-slate-500">{data.total.toLocaleString()} {noun}</p>
            </div>
            <div className={`overflow-x-auto transition-opacity ${fresh || failed ? '' : 'opacity-50'}`} aria-busy={!fresh && !failed}>
                <table className="dash-table min-w-full text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                        <tr>
                            {columns.map((column) => {
                                const by = sortable.find(({ label }) => label === column.label)
                                const active = by && by.key === sorted
                                const Icon = !active ? ArrowUpDownIcon : query.dir === 'desc' ? ArrowDownIcon : ArrowUpIcon
                                return (
                                    <th key={column.label} aria-sort={active ? (query.dir === 'desc' ? 'descending' : 'ascending') : undefined} className={`px-4 py-2.5 text-left font-medium ${column.className || ''}`}>
                                        {by ? (
                                            <button type="button" onClick={() => sortBy(by)} className={`inline-flex items-center gap-1.5 whitespace-nowrap hover:text-slate-800 ${active ? 'text-slate-800' : ''}`}>
                                                {column.label} <Icon size={13} className={active ? 'text-green-700' : 'text-slate-300'} />
                                            </button>
                                        ) : column.label}
                                    </th>
                                )
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {failed
                            ? <tr><td colSpan={columns.length} className="px-4 py-12 text-center text-slate-400">{failed}</td></tr>
                            : data.items.map((item) => labelled(renderRow(item), columns))}
                        {!failed && !data.items.length && (
                            <tr><td colSpan={columns.length} className="px-4 py-12 text-center text-slate-400">{query.q || filtered ? `No ${noun} match your search or filters` : empty}</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
            <DashboardPagination page={data.page} pageCount={data.pageCount} onPage={(page) => choose({ page: String(page) })} size={size} onSize={resize} />
        </div>
    )
}

export default TableCard
