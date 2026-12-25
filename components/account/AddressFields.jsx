'use client'
import FieldError, { errorProps } from "@/components/FieldError"
import Required from "@/components/Required"
import { countries } from "@/lib/phone"

export const provinces = ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim']
export const EMPTY_ADDRESS = { street: '', city: '', state: '', zip: '', country: 'Nepal' }

// A delivery address. In Nepal a place is found by its area and a landmark, the province is one of
// seven, and nobody needs a postal code. Other countries get the usual fields. optional: it can
// all stay empty. errors are those of useValidation().
const AddressFields = ({ value, onChange, className, pair, disabled, optional = false, errors = {} }) => {
    const nepal = value.country === 'Nepal'
    const set = (event) => onChange({ ...value, [event.target.name]: event.target.value })
    const field = (name, label, props) => (
        <label className="block"><span>{label}{props.required && <Required />}</span>
            <input name={name} value={value[name]} onChange={set} disabled={disabled} className={className} {...props} {...errorProps(errors, name)} />
            <FieldError errors={errors} name={name} />
        </label>
    )
    // An older address can have a country or a province that is written in another way.
    const names = countries.map(({ name }) => name)
    return (
        <>
            <label className="block"><span>Country{!optional && <Required />}</span>
                <select name="country" value={value.country} onChange={(event) => onChange({ ...value, country: event.target.value, state: '' })} disabled={disabled} autoComplete="country-name" className={className} required>
                    {!names.includes(value.country) && <option>{value.country}</option>}
                    {names.map((name) => <option key={name}>{name}</option>)}
                </select>
            </label>
            {field('street', nepal ? 'Area, street and landmark' : 'Street and house number', { autoComplete: 'street-address', maxLength: 200, required: !optional, placeholder: nepal ? 'Baneshwor, Shantinagar, near the temple' : undefined })}
            <div className={pair}>
                {field('city', nepal ? 'City or municipality' : 'City', { autoComplete: 'address-level2', maxLength: 80, required: !optional })}
                {nepal ? (
                    <label className="block"><span>Province{!optional && <Required />}</span>
                        <select name="state" value={value.state} onChange={set} disabled={disabled} className={className} required={!optional} {...errorProps(errors, 'state')}>
                            <option value="">Choose</option>
                            {value.state && !provinces.includes(value.state) && <option>{value.state}</option>}
                            {provinces.map((name) => <option key={name}>{name}</option>)}
                        </select>
                        <FieldError errors={errors} name="state" />
                    </label>
                ) : field('state', 'State or region', { autoComplete: 'address-level1', maxLength: 80, required: !optional })}
            </div>
            {!nepal && field('zip', 'Postal code', { autoComplete: 'postal-code', maxLength: 20 })}
        </>
    )
}

export default AddressFields
