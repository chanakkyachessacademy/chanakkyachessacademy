'use client'

import React, { Fragment, useCallback, useState } from 'react'
import { toast } from '@payloadcms/ui'

import './index.scss'

const SuccessMessage: React.FC = () => (
  <div>
    <strong>Chess Academy Database Seeded!</strong>
    <div style={{ marginTop: '4px' }}>
      You can now{' '}
      <a target="_blank" rel="noopener noreferrer" href="/" style={{ textDecoration: 'underline', fontWeight: 'bold' }}>
        visit the website
      </a>{' '}
      to explore video classes, tournaments, games, and puzzles.
    </div>
  </div>
)

export const SeedButton: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [seeded, setSeeded] = useState(false)
  const [error, setError] = useState<null | string>(null)

  const handleClick = useCallback(
    async (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault()

      if (loading) {
        toast.info('Seeding already in progress, please wait...')
        return
      }

      setLoading(true)
      setError(null)

      try {
        toast.promise(
          new Promise((resolve, reject) => {
            fetch('/next/seed', { method: 'POST', credentials: 'include' })
              .then(async (res) => {
                if (res.ok) {
                  setSeeded(true)
                  setLoading(false)
                  resolve(true)
                } else {
                  const errorText = await res.text().catch(() => '')
                  const msg = errorText || 'Failed to seed database.'
                  setError(msg)
                  setLoading(false)
                  reject(msg)
                }
              })
              .catch((err) => {
                const msg = err instanceof Error ? err.message : String(err)
                setError(msg)
                setLoading(false)
                reject(msg)
              })
          }),
          {
            loading: 'Seeding database with 16 video classes, tournaments, games, and puzzles...',
            success: <SuccessMessage />,
            error: (err) => `Seeding failed: ${err || 'Please check server logs.'}`,
          },
        )
      } catch (err) {
        const errStr = err instanceof Error ? err.message : String(err)
        setError(errStr)
        setLoading(false)
      }
    },
    [loading],
  )

  let buttonText = '🌱 Seed Chess Academy Database'
  if (loading) buttonText = '⏳ Seeding Database in Progress...'
  if (seeded) buttonText = '✅ Database Seeded Successfully'

  return (
    <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
      <button
        className="seedButton"
        disabled={loading}
        onClick={handleClick}
        type="button"
      >
        {buttonText}
      </button>
      {error && (
        <span style={{ color: '#ef4444', fontSize: '13px' }}>
          Error: {error}
        </span>
      )}
    </div>
  )
}
