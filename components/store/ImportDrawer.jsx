'use client'
import { useRef, useState } from "react"
import { CheckCircle2Icon, DownloadIcon, FileSpreadsheetIcon, TriangleAlertIcon } from "lucide-react"
import toast from "react-hot-toast"
import Drawer from "@/components/dashboard/Drawer"
import { api } from "@/lib/api"
import { notify } from "@/lib/notify"

const MAX_BYTES = 2_000_000
const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

const kinds = {
    products: {
        title: 'Import products',
        downloads: [{ label: 'Example file', query: '?example=1', name: 'products-example.csv' }, { label: 'My products', query: '', name: 'my-products.csv' }],
        help: [
            'To add products, start from the example file. Each row is one product and needs a name, a description, a category and a price.',
            'To change products, download yours, edit the cells and upload the file again. Empty cells change nothing.',
            'The quantity counts for new products only. For the others, import the stock on the inventory page.',
        ],
        create: 'New', update: 'Changed',
        verb: ({ create, update }) => [create && `add ${plural(create, 'product')}`, update && `change ${create ? update : plural(update, 'product')}`].filter(Boolean).join(' and '),
    },
    inventory: {
        title: 'Import stock',
        downloads: [{ label: 'My stock', query: '', name: 'my-stock.csv' }],
        help: [
            'Download your stock. There is a row for every product, and for each color and size.',
            'Fill in New quantity for what you counted, or Change for what came in or went out, such as 20 or -3. Leave the other rows as they are.',
            'Upload the file again. The stock history shows every change.',
        ],
        create: 'New', update: 'Changed',
        verb: ({ update }) => `change ${plural(update, 'row')}`,
    },
}

// Excel in some countries does not save as UTF-8.
async function textOf(file) {
    const bytes = await file.arrayBuffer()
    const [a, b] = new Uint8Array(bytes)
    if ((a === 0xff && b === 0xfe) || (a === 0xfe && b === 0xff)) return new TextDecoder(a === 0xff ? 'utf-16le' : 'utf-16be').decode(bytes)
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
        return new TextDecoder('windows-1252').decode(bytes)
    }
}

const count = (rows) => rows.reduce((sum, { action }) => ({ ...sum, [action]: sum[action] + 1 }), { create: 0, update: 0, same: 0, skip: 0 })

const Rows = ({ rows, kind }) => (
    <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {rows.slice(0, 200).map(({ row, name, action, text, problem }) => (
            <li key={row} className="flex gap-3 px-3 py-2.5">
                <span className="w-14 shrink-0 text-xs leading-5 tabular-nums text-slate-400">Row {row}</span>
                <div className="min-w-0 flex-1">
                    <p className="font-medium wrap-anywhere text-slate-800">{name || 'No name'}</p>
                    <p className={problem ? 'text-red-600' : ''}>{problem || text}</p>
                </div>
                {!problem && <span className={`h-fit rounded-md px-2 py-0.5 text-xs font-medium ${action === 'create' ? 'bg-green-100 text-green-800' : 'bg-sky-100 text-sky-900'}`}>{kind[action]}</span>}
            </li>
        ))}
        {rows.length > 200 && <li className="px-3 py-2.5">And {rows.length - 200} more</li>}
    </ul>
)

// Products or stock from a CSV file: choose it, see what it would do, and save that.
const ImportDrawer = ({ kind: name, onClose }) => {
    const kind = kinds[name]
    const path = `/api/vendor/import/${name}`
    const input = useRef(null)
    const [over, setOver] = useState(false)
    const [reading, setReading] = useState(false)
    // { name, csv, rows, newCategories, unknown, atOnce }
    const [file, setFile] = useState(null)
    const [error, setError] = useState('')
    // How many rows are done, or null while nothing is saved.
    const [progress, setProgress] = useState(null)
    // { rows, stopped }: what came of it.
    const [result, setResult] = useState(null)

    const download = async ({ query, name: fileName }) => {
        const data = await notify(api(path + query), 'Preparing file...', 'File is ready')
        if (!data) return
        // Excel needs the mark at the start to read it as UTF-8.
        const url = URL.createObjectURL(new Blob(['\uFEFF', data.csv], { type: 'text/csv' }))
        Object.assign(document.createElement('a'), { href: url, download: fileName }).click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

    const choose = async (chosen) => {
        if (!chosen || reading) return
        setError('')
        setFile(null)
        if (/\.(xlsx?|ods|numbers)$/i.test(chosen.name)) return setError('This is a spreadsheet file. In Excel choose File, Save As, "CSV UTF-8". In Google Sheets choose File, Download, "Comma-separated values". Then upload that file.')
        if (chosen.size > MAX_BYTES) return setError('The file is larger than 2 MB. Split it into smaller ones.')
        setReading(true)
        try {
            const csv = await textOf(chosen)
            setFile({ name: chosen.name, csv, ...(await api(`${path}/preview`, { method: 'POST', body: { csv } })) })
        } catch (failed) {
            setError(failed.status ? failed.message : 'No connection. Check your internet and try again.')
        }
        setReading(false)
    }

    const counts = file && count(file.rows)
    const todo = file ? file.rows.filter(({ action }) => action === 'create' || action === 'update') : []

    const save = async () => {
        const saved = []
        let stopped = ''
        setProgress(0)
        for (let at = 0; at < todo.length; at += file.atOnce) {
            const part = todo.slice(at, at + file.atOnce).map(({ row }) => row)
            try {
                saved.push(...(await api(path, { method: 'POST', body: { csv: file.csv, rows: part } })).results)
            } catch (failed) {
                stopped = failed.status
                    ? `${failed.message}. Rows from ${part[0]} on are not saved.`
                    : `The connection was lost. Rows ${part[0]} to ${part.at(-1)} may or may not be saved, and the ones after them are not. Look at them before you import them again.`
                break
            }
            setProgress(at + part.length)
        }
        setProgress(null)
        setResult({ rows: saved, stopped })
        if (!stopped) toast.success('Import finished')
    }

    if (result) {
        const done = count(result.rows)
        const failed = [...file.rows, ...result.rows].filter(({ problem }) => problem).sort((a, b) => a.row - b.row)
        return (
            <Drawer wide title={kind.title} text={file.name} onClose={onClose} footer={<button type="button" onClick={onClose} className="rounded-lg bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800">Done</button>}>
                <p role="status" className="flex items-center gap-2 text-base font-medium text-slate-800"><CheckCircle2Icon size={20} className="text-green-700" /> {[done.create && `${plural(done.create, 'product')} added`, done.update && `${plural(done.update, name === 'products' ? 'product' : 'row')} changed`].filter(Boolean).join(', ') || 'Nothing was saved'}</p>
                {result.stopped && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-red-700">{result.stopped}</p>}
                {failed.length > 0 && (
                    <>
                        <p className="mt-6 mb-2 font-medium text-slate-800">{plural(failed.length, 'row')} not saved</p>
                        <p className="mb-3">Correct them in your file and upload it again. The rows that are saved stay as they are.</p>
                        <Rows rows={failed} kind={kind} />
                    </>
                )}
            </Drawer>
        )
    }

    const verb = todo.length ? kind.verb(counts) : ''
    return (
        <Drawer
            wide
            title={kind.title}
            text="From a CSV file, made with Excel or Google Sheets"
            onClose={onClose}
            dirty={todo.length > 0}
            saving={progress !== null}
            submitLabel={progress !== null ? `${progress} of ${todo.length}...` : verb[0]?.toUpperCase() + verb.slice(1)}
            onSubmit={todo.length ? save : undefined}
        >
            {!file && (
                <>
                    <ol className="list-decimal space-y-2 pl-5 marker:text-slate-400">{kind.help.map((line) => <li key={line}>{line}</li>)}</ol>
                    <div className="mt-4 mb-6 flex flex-wrap gap-2">
                        {kind.downloads.map((item) => <button key={item.label} type="button" onClick={() => download(item)} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-700 hover:bg-slate-100"><DownloadIcon size={16} /> {item.label}</button>)}
                    </div>
                </>
            )}

            <input ref={input} type="file" accept=".csv,.tsv,.txt,text/csv,.xls,.xlsx" className="sr-only" tabIndex={-1} aria-label="CSV file" onChange={(event) => { choose(event.target.files[0]); event.target.value = '' }} />
            <button
                type="button"
                disabled={reading || progress !== null}
                onClick={() => input.current.click()}
                onDragOver={(event) => { event.preventDefault(); setOver(true) }}
                onDragLeave={() => setOver(false)}
                onDrop={(event) => { event.preventDefault(); setOver(false); choose(event.dataTransfer.files[0]) }}
                className={`flex w-full items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 text-slate-700 transition disabled:opacity-60 ${file ? 'py-3' : 'py-10'} ${over ? 'border-green-600 bg-green-50' : 'border-slate-300 hover:border-green-600'}`}
            >
                <FileSpreadsheetIcon size={22} className="shrink-0 text-green-700" />
                <span className="min-w-0 wrap-anywhere">{reading ? 'Reading the file...' : file ? <>{file.name}. <u>Choose another</u></> : <>Drop your file here, or <u>choose it</u></>}</span>
            </button>
            {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-red-700">{error}</p>}

            {file && (
                <div role="status">
                    <p className="mt-6 text-base font-medium text-slate-800">{todo.length ? `This will ${verb}` : 'There is nothing to import'}</p>
                    <p className="mt-1">{[counts.same && `${plural(counts.same, 'row')} without a change`, counts.skip && `${plural(counts.skip, 'row')} with a mistake`].filter(Boolean).join(', ') || 'Every row is fine.'}</p>
                    {file.newCategories.length > 0 && <p className="mt-3">New {file.newCategories.length === 1 ? 'category' : 'categories'}: <b className="font-medium text-slate-800">{file.newCategories.join(', ')}</b></p>}
                    {file.unknown.length > 0 && <p className="mt-3">These columns are not used: {file.unknown.join(', ')}</p>}
                </div>
            )}
            {counts?.skip > 0 && (
                <div className="mt-6">
                    <p className="mb-2 flex items-center gap-2 font-medium text-slate-800"><TriangleAlertIcon size={16} className="text-red-600" /> {todo.length ? 'Not imported because of a mistake' : 'With a mistake'}</p>
                    <Rows rows={file.rows.filter(({ action }) => action === 'skip')} kind={kind} />
                </div>
            )}
            {todo.length > 0 && (
                <div className="mt-6">
                    <p className="mb-2 font-medium text-slate-800">To import</p>
                    <Rows rows={todo} kind={kind} />
                </div>
            )}
        </Drawer>
    )
}

export default ImportDrawer
