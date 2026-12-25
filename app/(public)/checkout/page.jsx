import { Suspense } from "react"
import Checkout from "@/components/Checkout"
import Loading from "@/components/Loading"

export const metadata = { title: 'Checkout - Yetiwize' }

export default function CheckoutPage() {
    return <Suspense fallback={<Loading />}><Checkout /></Suspense>
}
