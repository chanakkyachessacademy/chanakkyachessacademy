import 'server-only'

export function isBookingDemo() {
  return (
    process.env.NODE_ENV === 'development' &&
    process.env.QA_DISPOSABLE_DATA === '1' &&
    process.env.QA_CLIENT_DEMO === '1' &&
    /^mongodb:\/\/127\.0\.0\.1:27017\/chess_qa_booking_\d+$/.test(process.env.DATABASE_URL ?? '') &&
    /^http:\/\/localhost:\d+$/.test(process.env.NEXT_PUBLIC_SERVER_URL ?? '')
  )
}
