'use client'
import { useState } from "react"
import Link from "@/components/Link"
import Loading from "@/components/Loading"
import AdminTabs from "@/components/admin/AdminTabs"
import ProviderCard, { ProviderSection } from "@/components/providers/ProviderCard"
import ProviderDrawer from "@/components/providers/ProviderDrawer"
import SmsDrawer from "@/components/providers/SmsDrawer"
import { api } from "@/lib/api"
import { useLoaded } from "@/lib/loaded"
import { useNavigate } from "@/lib/navigation"
import { notify } from "@/lib/notify"

const smsStatus = (sms) => {
    if (!sms.hasApiKey) return 'NOT_CONNECTED'
    if (sms.lastError && (!sms.lastSentAt || sms.lastErrorAt > sms.lastSentAt)) return 'CONNECTION_FAILED'
    if (!sms.enabled) return 'DISABLED'
    return sms.ready ? 'CONNECTED' : 'CONFIGURATION_REQUIRED'
}
const access = { NONE: 'Stores cannot connect their own account.', SELECTED: 'Chosen stores can connect their own account.', ALL: 'Every store can connect its own account.' }

export default function SettingsIntegrations() {
    const navigate = useNavigate()
    const { data, failed } = useLoaded('/api/admin/providers')
    const { data: sms } = useLoaded('/api/admin/sms')
    const { data: apps } = useLoaded('/api/admin/integrations')
    // The key of a provider, 'sms', or null.
    const [open, setOpen] = useState(null)

    if (!data || !sms || !apps) return failed ? <p className="py-20 text-center text-slate-400">{failed}</p> : <Loading />

    const ga4 = apps.integrations.find(({ key }) => key === 'ga4')
    const selected = data.providers.find(({ key }) => key === open)
    const toggle = (item, path, body = {}) => {
        const next = !item.enabled
        if (!next && !confirm(`Turn ${item.name} off? It stops working right away. The settings are kept.`)) return
        notify(api(path, { method: 'PUT', body: { ...body, enabled: next } }), 'Saving...', `${item.name} is ${next ? 'on' : 'off'}`)
    }
    const cards = (category) => data.providers.filter((item) => item.category === category).map((item) => (
        <ProviderCard
            key={item.key}
            provider={item}
            note={`${access[item.vendorAccess]}${item.connectedStores ? ` ${item.connectedStores} connected.` : ''}`}
            onToggle={() => toggle(item, `/api/admin/providers/${item.key}`)}
            onConfigure={() => setOpen(item.key)}
            onTest={!item.byHand && item.fields.every(({ filled }) => filled) ? () => api(`/api/admin/providers/${item.key}/test`, { method: 'POST' }) : undefined}
        />
    ))

    return (
        <>
            <AdminTabs group="Settings" />
            <p className="mb-8 max-w-3xl text-sm text-slate-500">The services Yetiwize works with. Keys are encrypted when you save them and are never shown again. Which apps come with which plan is under <Link href="/admin/integrations" className="font-medium text-green-700 hover:underline">Store apps</Link>.</p>

            <ProviderSection title="Payment Gateways" text="Shoppers see a gateway at the checkout once it is on and an account is connected. Cash on delivery is always there.">{cards('payments')}</ProviderSection>
            <ProviderSection title="SMS Services">
                <ProviderCard
                    provider={{ key: 'sms', name: 'EK Message', description: 'Sends the codes that confirm a phone number, and news about orders.', status: smsStatus(sms), enabled: sms.enabled, lastOkAt: sms.lastSentAt, lastError: sms.lastError, lastErrorAt: sms.lastErrorAt }}
                    onToggle={() => toggle({ name: 'EK Message', enabled: sms.enabled }, '/api/admin/sms', { templateId: sms.templateId, senderId: sms.senderId, news: sms.news, adminPhone: sms.adminPhone })}
                    onConfigure={() => setOpen('sms')}
                />
            </ProviderSection>
            <ProviderSection title="Shipping & Delivery" text="API access is free with these couriers. The deliveries are not: each has its own prices.">{cards('shipping')}</ProviderSection>
            {ga4 && (
                <ProviderSection title="Analytics">
                    <ProviderCard
                        provider={{ key: 'ga4', name: 'Google Analytics 4', description: 'Every store enters its own Measurement ID and only gets what happens in its own store.', status: ga4.enabled ? 'CONNECTED' : 'DISABLED', enabled: ga4.enabled }}
                        note={`${ga4.stores} ${ga4.stores === 1 ? 'store uses' : 'stores use'} it.`}
                        onToggle={() => toggle(ga4, '/api/admin/integrations/ga4')}
                        onConfigure={() => navigate('/admin/integrations')}
                        configureLabel="Choose plans"
                    />
                </ProviderSection>
            )}

            {selected && <ProviderDrawer provider={selected} path={`/api/admin/providers/${selected.key}`} onClose={() => setOpen(null)} />}
            {open === 'sms' && <SmsDrawer settings={sms} onClose={() => setOpen(null)} />}
        </>
    )
}
