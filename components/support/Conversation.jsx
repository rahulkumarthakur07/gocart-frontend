'use client'
import { useRef, useState } from "react"
import { ImagePlusIcon, XIcon } from "lucide-react"
import toast from "react-hot-toast"
import { drawerField } from "@/components/dashboard/Drawer"
import { imageUrl, thumbUrl } from "@/lib/images"
import { uploadImage } from "@/lib/upload"

const MOST = 4
export const ticketTones = { OPEN: 'pending', IN_PROGRESS: 'shipped', WAITING_FOR_VENDOR: 'requested', RESOLVED: 'approved', CLOSED: 'off' }
export const ticketTime = (date) => new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

// Text and pictures. value: { message, images }.
export const MessageFields = ({ value, onChange, label, disabled, required = true }) => {
    const [uploading, setUploading] = useState(false)
    // What is typed while a picture is on its way stays.
    const latest = useRef(value)
    latest.current = value

    const add = async (event) => {
        const files = [...event.target.files].slice(0, MOST - value.images.length)
        event.target.value = ''
        setUploading(true)
        try {
            const urls = await Promise.all(files.map(uploadImage))
            onChange({ ...latest.current, images: [...latest.current.images, ...urls].slice(0, MOST) })
        } catch (error) {
            toast.error(error.message)
        }
        setUploading(false)
    }

    return (
        <div>
            <label className="block">{label}
                <textarea value={value.message} onChange={(e) => onChange({ ...value, message: e.target.value })} rows={5} maxLength={5000} disabled={disabled} required={required && !value.images.length} className={`${drawerField} resize-y`} />
            </label>
            <div className="mt-3 flex flex-wrap items-center gap-3">
                {value.images.map((url) => (
                    <span key={url} className="relative">
                        <img src={thumbUrl(url)} alt="Attached picture" className="size-16 rounded-lg border border-slate-200 object-cover" />
                        <button type="button" aria-label="Remove picture" onClick={() => onChange({ ...value, images: value.images.filter((item) => item !== url) })} className="absolute -right-2 -top-2 rounded-full bg-slate-800 p-1 text-white"><XIcon size={12} /></button>
                    </span>
                ))}
                {value.images.length < MOST && (
                    <label className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50 focus-within:border-green-600 ${uploading || disabled ? 'pointer-events-none opacity-60' : ''}`}>
                        <ImagePlusIcon size={16} /> {uploading ? 'Uploading...' : 'Add pictures'}
                        <input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={uploading || disabled} onChange={add} className="sr-only" />
                    </label>
                )}
            </div>
            <p className="mt-1.5 text-xs">Up to {MOST} pictures, PNG, JPEG or WebP, 4 MB each.</p>
        </div>
    )
}

// ticket is the answer of the API, with its messages. side: 'store' or 'admin'.
const Conversation = ({ ticket, side }) => (
    <ol aria-label="Conversation" className="space-y-4">
        {ticket.messages.map((message) => {
            if (message.event) return <li key={message.id} className="text-center text-xs">{message.fromSupport && side === 'store' ? 'Yetiwize support' : message.author} set it to {ticket.statuses[message.event]}, {ticketTime(message.createdAt)}</li>
            const mine = message.fromSupport === (side === 'admin')
            return (
                <li key={message.id} className={`rounded-xl p-4 ${mine ? 'ml-6 bg-green-50' : 'mr-6 bg-slate-100'}`}>
                    <p className="flex flex-wrap justify-between gap-x-3 text-xs"><b className="font-medium text-slate-800">{message.author}{message.fromSupport && ', Yetiwize support'}</b> <time dateTime={message.createdAt}>{ticketTime(message.createdAt)}</time></p>
                    {message.body && <p className="mt-1.5 whitespace-pre-wrap break-words text-slate-800">{message.body}</p>}
                    {message.images.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                            {message.images.map((url) => <a key={url} href={imageUrl(url)} target="_blank" rel="noopener noreferrer"><img src={thumbUrl(url)} alt="Attached picture, opens in a new tab" className="size-20 rounded-lg border border-slate-200 bg-white object-cover" /></a>)}
                        </div>
                    )}
                </li>
            )
        })}
    </ol>
)

export default Conversation
