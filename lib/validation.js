import { useState } from "react"
import { nepaliMobile, parsePhone } from "./phone"

// For the pattern of an email field: the browser alone also takes "name@example".
export const EMAIL = '[^@\\s]+@[^@\\s]+\\.[^@\\s.]{2,}'
export const MIN_PASSWORD = 8

// What is wrong with a mobile number, or ''. The API has the same rules.
export function mobileProblem(value, { nepalOnly } = {}) {
    if (!value.trim()) return ''
    const { country, number } = parsePhone(value)
    if (nepalOnly && country && country !== 'NP') return 'We can only send the code to Nepali numbers (+977) for now'
    if (country === 'NP') return nepaliMobile(value) ? '' : 'Enter the 10 digits of a Nepali mobile number, such as 98XXXXXXXX'
    const digits = value.replace(/\D/g, '').length
    return country && number.replace(/\D/g, '').length >= 4 && digits >= 8 && digits <= 15 ? '' : 'Enter a valid mobile number with its country code'
}

function nameOf(field) {
    const label = field.labels?.[0]?.cloneNode(true)
    label?.querySelectorAll('[aria-hidden], input, select, button, small').forEach((node) => node.remove())
    const text = (label?.textContent || field.name).trim()
    return text[0].toLowerCase() + text.slice(1)
}

function problemOf(field) {
    const { validity, value } = field
    if (field.required && !value.trim()) return `${field.tagName === 'SELECT' ? 'Choose' : 'Enter'} your ${nameOf(field)}`
    if (validity.customError) return field.validationMessage
    if (field.minLength > 0 && value && value.length < field.minLength) return `Use at least ${field.minLength} characters`
    if (validity.valid) return ''
    return field.type === 'email' ? 'Enter a valid email address, such as name@example.com' : field.validationMessage
}

// Checks a form by the rules on its fields (required, type, minLength...), and says what is wrong
// under each instead of in a bubble of the browser. errors is { [name]: text }. Put `form` on the
// <form>, call check(form) before sending, and show a FieldError for every field.
export function useValidation() {
    const [errors, setErrors] = useState({})
    const put = (name, text) => setErrors((all) => ({ ...all, [name]: text }))
    return {
        errors,
        setErrors,
        form: {
            noValidate: true,
            // The country code has no name of its own: it belongs to its number.
            onChange: ({ target }) => put(target.name || target.dataset.for, ''),
            // Not on the way to a button: the text would move it from under the mouse.
            onBlur: ({ target, relatedTarget }) => {
                if (target.name && target.willValidate && target.value && !relatedTarget?.closest('button, a')) put(target.name, problemOf(target))
            },
        },
        check(form) {
            const wrong = [...form.elements].filter((field) => field.name && field.willValidate && problemOf(field))
            setErrors(Object.fromEntries(wrong.map((field) => [field.name, problemOf(field)])))
            wrong[0]?.focus()
            return !wrong.length
        },
    }
}
