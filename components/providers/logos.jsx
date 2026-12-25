import { BarChart3Icon, MessageSquareTextIcon } from "lucide-react"

// A tile in the color of each provider. Their logos belong to them, so none is copied here.
const marks = {
    esewa: ['eS', '#3f8f2f'], khalti: ['K', '#5c2d91'], fonepay: ['fp', '#c8102e'],
    ncm: ['NCM', '#1d4e89'], pathao: ['P', '#c62828'], upaya: ['U', '#0f766e'],
    sms: [MessageSquareTextIcon, '#0f6b34'], ga4: [BarChart3Icon, '#b45309'],
}

const ProviderLogo = ({ id, size = 40 }) => {
    const [Mark, background] = marks[id] || [id.charAt(0).toUpperCase(), '#475569']
    return (
        <span aria-hidden className="flex shrink-0 items-center justify-center rounded-lg font-semibold text-white" style={{ background, width: size, height: size, fontSize: typeof Mark === 'string' && Mark.length > 2 ? size * 0.3 : size * 0.42 }}>
            {typeof Mark === 'string' ? Mark : <Mark size={size * 0.5} />}
        </span>
    )
}

export default ProviderLogo
