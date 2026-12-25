'use client'
import { useEffect, useRef, useState } from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"

// A password field with an eye that shows what was typed. className is that of the field.
// problem: what is wrong with it, besides its own rules.
const PasswordInput = ({ className = '', problem = '', ...props }) => {
    const [shown, setShown] = useState(false)
    const input = useRef(null)
    useEffect(() => input.current.setCustomValidity(problem), [problem])
    const label = shown ? 'Hide password' : 'Show password'
    const Icon = shown ? EyeOffIcon : EyeIcon
    return (
        <span className="relative block">
            <input ref={input} type={shown ? 'text' : 'password'} maxLength={72} className={`${className} pr-11!`} {...props} />
            <button type="button" aria-label={label} title={label} disabled={props.disabled} onClick={() => setShown(!shown)} className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center rounded-lg opacity-60 hover:opacity-100 focus-visible:opacity-100"><Icon size={18} /></button>
        </span>
    )
}

export default PasswordInput
