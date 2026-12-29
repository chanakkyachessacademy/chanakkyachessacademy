export const paymentRegionKey = 'academy-payment-region'
export type PaymentRegion = 'india' | 'international'

export function readPaymentRegion(): PaymentRegion | null {
  const saved = window.localStorage.getItem(paymentRegionKey)
  return saved === 'india' || saved === 'international' ? saved : null
}
