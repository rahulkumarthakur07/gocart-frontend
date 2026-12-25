'use client'
import { useRef } from 'react'
import { Provider } from 'react-redux'
import { makeStore } from '../lib/store'
import AccountHost from '@/components/account/AccountHost'
import ShopAnalytics from '@/components/ShopAnalytics'
import StoreSync from '@/components/StoreSync'

export default function StoreProvider({ children }) {
  const storeRef = useRef(undefined)
  if (!storeRef.current) {
    // Create the store instance the first time this renders
    storeRef.current = makeStore()
  }

  return <Provider store={storeRef.current}><StoreSync />{children}<AccountHost /><ShopAnalytics /></Provider>
}