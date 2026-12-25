import { useEffect } from "react"

const TAWK = /^[a-z0-9]+$/i

// settings: { propertyId, widgetId }, or nothing for no chat. tawk.to puts its widget on the page itself, so it stays when someone goes on to
// another page: it is hidden there, and shown again here. It is loaded once, whoever asks.
export function useTawk(settings) {
    const { propertyId, widgetId } = settings || {}
    useEffect(() => {
        if (!TAWK.test(propertyId || '') || !TAWK.test(widgetId || '')) return
        const id = `${propertyId}/${widgetId}`
        const tawk = window.Tawk_API = window.Tawk_API || {}
        const loaded = window.gocartTawk
        window.gocartTawkShown = true
        // Until it has loaded, onLoad does this.
        const sync = () => window.gocartTawkShown ? tawk.showWidget?.() : tawk.hideWidget?.()

        if (!loaded) {
            window.gocartTawk = id
            tawk.onLoad = () => {
                sync()
                // Another store was opened while it loaded.
                if (window.gocartTawk !== id) {
                    const [property, widget] = window.gocartTawk.split('/')
                    tawk.switchWidget?.({ propertyId: property, widgetId: widget }, sync)
                }
            }
            const script = Object.assign(document.createElement('script'), { async: true, src: `https://embed.tawk.to/${id}`, crossOrigin: '*' })
            document.head.append(script)
        } else {
            window.gocartTawk = id
            if (loaded !== id) tawk.switchWidget?.({ propertyId, widgetId }, sync)
            else sync()
        }
        return () => {
            window.gocartTawkShown = false
            tawk.hideWidget?.()
        }
    }, [propertyId, widgetId])
}
