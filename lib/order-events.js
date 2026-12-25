import { api, apiFetch } from "./api"

const PATH = '/api/vendor/order-events'
// A stream says something every 20 seconds. After this long it is dead, or held back on the way.
const SILENCE = 45_000
const FIRST_WORD = 8_000
const ASK_EVERY = 15_000
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Calls onOrder for each new order of the store until the returned function is called. It reads a
// stream with fetch, not EventSource, because that cannot send the sign-in token. If the stream
// says nothing, as behind a proxy that collects answers, it asks every few seconds instead.
export function listenForOrders(onOrder) {
    const seen = new Set()
    let abort = new AbortController()
    let running = true
    // The server's clock at the last word from it. What came in since then is told again.
    let since = null

    const tell = (order) => {
        if (!running || seen.has(order.id)) return
        seen.add(order.id)
        onOrder(order)
    }

    // Resolves to whether the server said anything.
    const stream = async () => {
        abort = new AbortController()
        const { signal } = abort
        let spoke = false
        let timer = setTimeout(() => abort.abort(), FIRST_WORD)
        try {
            const res = await apiFetch(`${PATH}${since ? `?since=${encodeURIComponent(since)}` : ''}`, { headers: { Accept: 'text/event-stream' }, signal, cache: 'no-store' })
            if ([401, 403].includes(res.status)) running = false
            if (!res.ok || !res.body) return false
            const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
            let text = ''
            for (;;) {
                const { done, value } = await reader.read()
                if (done) return spoke
                clearTimeout(timer)
                timer = setTimeout(() => abort.abort(), SILENCE)
                text += value
                const parts = text.split('\n\n')
                text = parts.pop()
                for (const part of parts) {
                    const [, event, data] = part.match(/^event: (\w+)\ndata: (.*)$/) ?? []
                    if (!event) continue
                    spoke = true
                    const message = JSON.parse(data)
                    if (message.now) since = message.now
                    if (event === 'order') tell(message)
                }
            }
        } catch {
            return spoke
        } finally {
            clearTimeout(timer)
        }
    }

    const ask = async () => {
        try {
            const { now, orders } = await api(`${PATH}${since ? `?since=${encodeURIComponent(since)}` : ''}`)
            since = now
            orders.forEach(tell)
        } catch (error) {
            if ([401, 403].includes(error.status)) running = false
        }
    }

    const run = async () => {
        let silent = 0
        while (running) {
            // After three streams without a word it only asks.
            if (silent < 3) {
                if (await stream()) {
                    silent = 0
                    await wait(1_000)
                    continue
                }
                silent += 1
            }
            if (!running) return
            await ask()
            await wait(ASK_EVERY)
        }
    }
    run()

    return () => {
        running = false
        abort.abort()
    }
}
