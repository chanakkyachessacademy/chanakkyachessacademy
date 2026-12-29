import { getPortal } from '@/lib/portal'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (getPortal(user) !== 'student') return NextResponse.json({ error: 'A student account is required.' }, { status: 403 })

    const payload = await getPayload({ config: configPromise })

    const payments = await payload.find({
      collection: 'payments',
      where: {
        user: { equals: user.id },
      },
      sort: '-createdAt',
      limit: 50,
    })

    return NextResponse.json({
      payments: payments.docs,
      total: payments.totalDocs,
    })
  } catch (error: any) {
    console.error('Error fetching user payments:', error)
    return NextResponse.json({ error: 'Failed to fetch payments' }, { status: 500 })
  }
}
