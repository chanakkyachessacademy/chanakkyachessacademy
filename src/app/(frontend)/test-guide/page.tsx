import { notFound, redirect } from 'next/navigation'

export default function TestGuide() {
  if (process.env.NODE_ENV !== 'development') notFound()
  redirect('/test-guide/index.html')
}
