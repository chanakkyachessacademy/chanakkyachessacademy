import Link from 'next/link'
import { FileQuestion } from 'lucide-react'
import { PortalEmptyState } from '@/components/portal/portal-ui'
import { Button } from '@/components/ui/button'

export default function StudentRecordNotFound() {
  return (
    <PortalEmptyState
      icon={FileQuestion}
      title="Record not found"
      description="This record is no longer available to your account. Return to your dashboard to find your current classes and bookings."
      action={<Button asChild><Link href="/dashboard">Back to Student Dashboard</Link></Button>}
    />
  )
}
