import { Banner } from '@payloadcms/ui/elements/Banner'
import React from 'react'
import Link from 'next/link'
import { Suspense } from 'react'
import { PortalAccessNotice } from '@/components/auth/portal-access-notice'
import { InstallPortalApp } from '@/components/auth/install-portal-app'
import { adminOperationLinks } from '@/components/academy/admin-navigation'
import { SeedButton } from './SeedButton'
import { academyConfig } from '@/config/academy.config'

import './index.scss'

const baseClass = 'before-dashboard'

const BeforeDashboard: React.FC = () => {
  return (
    <div className={baseClass}>
      <Suspense><PortalAccessNotice /></Suspense>
      <div className="before-dashboard__heading">
        <h1>Admin Dashboard</h1>
        <InstallPortalApp title="Admin Dashboard" />
      </div>
      <nav aria-label="Management shortcuts" className="academy-admin-shortcuts">
        <Link href="/admin/collections/users">Users and Roles</Link>
        <Link href="/admin/collections/batches">Batches and Enrollment</Link>
        <Link href="/admin/collections/academy-fees">Academy Fees</Link>
        <Link href="/admin/collections/one-on-one-sessions">Private Bookings</Link>
        {adminOperationLinks.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
      </nav>
      {process.env.NODE_ENV !== 'production' && <Banner className={`${baseClass}__banner`} type="info">
        <h4 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 'bold' }}>
          ♟️ {academyConfig.name} Database Setup
        </h4>
        <p style={{ margin: '0 0 10px 0', fontSize: '14px', lineHeight: 1.5, opacity: 0.9 }}>
          If your website has missing content or you are setting up a fresh cloud database, click below to populate all 16 realistic video classes, tournaments, PGN games, daily puzzles, curriculum courses, and demo student & coach accounts.
        </p>
        <SeedButton />
      </Banner>}
    </div>
  )
}

export default BeforeDashboard
