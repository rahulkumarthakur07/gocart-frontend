import { api } from "./api"
import { notify } from "./notify"

// Turning a store's own account with a provider on or off, and forgetting it. base is
// /api/vendor/providers/payments or /shipping.
export const providerActions = (base) => ({
    toggle: (item) => {
        if (item.enabled && !confirm(`Turn ${item.name} off for your store? Your details are kept.`)) return
        return notify(api(`${base}/${item.key}`, { method: 'PUT', body: { enabled: !item.enabled } }), 'Saving...', `${item.name} is ${item.enabled ? 'off' : 'on'}`)
    },
    remove: (item) => confirm(`Disconnect ${item.name} and delete your details?`) && notify(api(`${base}/${item.key}`, { method: 'DELETE' }), 'Disconnecting...', `${item.name} is disconnected`),
})
