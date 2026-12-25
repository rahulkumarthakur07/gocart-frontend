'use client'
import { useEffect, useState } from "react"
import Avatar from "@/components/Avatar"
import { useImageCropper } from "@/components/ImageCropper"
import Loading from "@/components/Loading"
import PageTitle from "@/components/PageTitle"
import { api } from "@/lib/api"
import { fetchCurrentUser } from "@/lib/auth-client"
import AddressFields, { EMPTY_ADDRESS } from "@/components/account/AddressFields"
import FieldError, { errorProps } from "@/components/FieldError"
import { useValidation } from "@/lib/validation"
import PhoneInput from "@/components/PhoneInput"
import toast from "react-hot-toast"
import { useDispatch } from "react-redux"
import { setAddresses } from "@/lib/features/address/addressSlice"
import { notify } from "@/lib/notify"
import { uploadImage } from "@/lib/upload"
import Required from "@/components/Required"

const field = "p-2 px-4 outline-none border border-slate-200 aria-invalid:border-red-500 rounded w-full"

const formOf = ({ name, phone, whatsapp, address }) => ({ name, phone, whatsapp, address: { ...EMPTY_ADDRESS, ...address } })

// One profile for all stores: what is saved here is what every store and checkout uses.
export default function Profile() {

    const dispatch = useDispatch()
    const [user, setUser] = useState(null)
    const [form, setForm] = useState(null)
    const { name } = form || {}
    const { errors, form: formProps, check } = useValidation()
    // undefined: unchanged. '': removed. Otherwise the picked file and its preview.
    const [picture, setPicture] = useState(undefined)
    const [saving, setSaving] = useState(false)
    const [cropper, crop] = useImageCropper()

    useEffect(() => {
        api('/api/account')
            .then((profile) => {
                setUser(profile)
                setForm(formOf(profile))
            })
            .catch((error) => toast.error(error.message))
    }, [])

    const save = async () => {
        const { address, phone, ...rest } = form
        // An older account can have no address or number yet. A seller does not need one.
        const body = { ...rest, ...(phone && { phone }), ...(address.street && { address }) }
        const saved = await api('/api/account', { method: 'PATCH', body })
        if (picture === undefined) return saved
        const { user: { image } } = await api('/api/auth/me', { method: 'PATCH', body: { image: picture ? await uploadImage(picture.file) : '' } })
        return { ...saved, image }
    }

    const sameDigits = (a, b) => a.replace(/\D/g, '') === b.replace(/\D/g, '')

    const onSubmit = async (e) => {
        e.preventDefault()
        if (!check(e.currentTarget)) return
        setSaving(true)
        const saved = await notify(save(), 'Saving profile...', 'Profile saved')
        if (saved) {
            setUser(saved)
            setForm(formOf(saved))
            setPicture(undefined)
            // Updates the name in the header
            await fetchCurrentUser().catch(() => {})
            window.dispatchEvent(new Event('gocart-auth'))
            // For the checkout
            api('/api/addresses').then((list) => dispatch(setAddresses(list))).catch(() => {})
        }
        setSaving(false)
    }

    const pickPicture = async (e) => {
        const [picked] = e.target.files
        e.target.value = ''
        const file = await crop(picked, { title: 'Crop picture', round: true })
        if (file) setPicture({ file, preview: URL.createObjectURL(file) })
    }

    if (!user) return <Loading />

    const image = picture === undefined ? user.image : picture && picture.preview

    return (
        <>
            <PageTitle heading="Profile" text="One profile for every store on Yetiwize" linkText="Reset password" path="/forgot-password" />

            <form {...formProps} onSubmit={onSubmit} className="flex flex-col gap-5 max-w-lg text-sm text-slate-500">
                <div className="flex items-center gap-4">
                    <Avatar src={image} name={name} size={72} />
                    <label className="cursor-pointer text-green-500">
                        Change picture
                        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={pickPicture} hidden />
                    </label>
                    {image && <button type="button" onClick={() => setPicture('')} className="text-red-500 hover:text-red-800 transition">Remove</button>}
                </div>
                <label className="flex flex-col gap-2"><span>Full name<Required /></span><input name="name" value={name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={80} className={field} required {...errorProps(errors, 'name')} /><FieldError errors={errors} name="name" /></label>
                <label className="flex flex-col gap-2">Email<input type="email" value={user.email} className={`${field} bg-slate-50 text-slate-400`} disabled /></label>
                <div className="flex flex-col gap-3">
                    <label htmlFor="profile-phone">Mobile number{form.address.street && <Required />}</label>
                    <PhoneInput mobile id="profile-phone" name="phone" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} className="h-10 rounded border border-slate-200" required={Boolean(form.address.street)} {...errorProps(errors, 'phone')} />
                    <FieldError errors={errors} name="phone" />
                    {user.phone && (sameDigits(form.phone, user.phone)
                        ? <p className={user.phoneVerified ? 'text-green-700' : ''}>{user.phoneVerified ? 'Confirmed by SMS. You order without another code.' : 'Not confirmed yet. We send a code by SMS with your next order.'}</p>
                        : <p>A new number is confirmed by SMS with your next order.</p>)}
                    <label className="flex w-fit cursor-pointer items-center gap-2"><input type="checkbox" role="switch" checked={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.checked })} className="size-4 accent-green-700" /> This number has WhatsApp.</label>
                </div>
                <fieldset className="flex flex-col gap-4">
                    <legend className="mb-3 text-base font-medium text-slate-700">Delivery address</legend>
                    <AddressFields value={form.address} onChange={(address) => setForm({ ...form, address })} className={`${field} mt-2 bg-white`} pair="grid gap-4 sm:grid-cols-2" optional={!user.address && !form.address.street} errors={errors} />
                </fieldset>
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 rounded-lg bg-slate-50 px-4 py-3 text-xs">
                    <dt>Customer ID</dt><dd className="break-all text-slate-700">{user.id}</dd>
                    {user.createdAt && <><dt>Member since</dt><dd className="text-slate-700">{new Date(user.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}</dd></>}
                    <dt>Account</dt><dd className="text-slate-700">{user.status === 'active' ? 'Active' : 'Suspended'}{user.emailVerified && ', email verified'}{user.phoneVerified && ', phone verified'}</dd>
                </dl>
                {cropper}
                <button disabled={saving} className="w-fit bg-slate-800 text-white px-8 py-2.5 rounded hover:bg-slate-900 active:scale-95 transition disabled:opacity-60">Save Changes</button>
            </form>
        </>
    )
}
