'use client'
import { useField } from '@payloadcms/ui'
import { useState } from 'react'

export function WorksheetField({ path }: { path: string }) {
  const { value, setValue, errorMessage, showError } = useField<string>({ path })
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  return (
    <div style={{ marginBlock: '1rem' }}>
      <label
        style={{
          display: 'grid',
          gap: 10,
          padding: 20,
          border: '1px dashed var(--theme-elevation-400)',
          borderRadius: 8,
        }}
      >
        <strong>{value ? 'Replace PDF' : 'Choose a PDF'} · Up to 2 MB</strong>
        <input
          type="file"
          accept=".pdf,application/pdf"
          onChange={async (e) => {
            const input = e.currentTarget
            const file = input.files?.[0]
            if (!file) return
            setError('')
            try {
              if (
                file.size > 2000000 ||
                (await file.slice(0, 5).text()) !== '%PDF-' ||
                !(await file.slice(-1024).text()).includes('%%EOF')
              )
                throw new Error()
              const reader = new FileReader()
              reader.onload = () => {
                if (input.files?.[0] !== file) return
                setValue(String(reader.result).split(',')[1])
                setName(file.name)
              }
              reader.onerror = () => setError('Unable to read this file.')
              reader.readAsDataURL(file)
            } catch {
              if (input.files?.[0] !== file) return
              input.value = ''
              setError('Choose a complete PDF up to 2 MB. The attachment has not changed.')
            }
          }}
        />
        {value && (
          <span>
            {name || 'Current PDF'} · {((value.length * 0.75) / 1000000).toFixed(2)} MB attached
          </span>
        )}
      </label>
      {(error || showError) && <p role="alert">{error || errorMessage}</p>}
    </div>
  )
}
