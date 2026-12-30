'use client'
import { useField } from '@payloadcms/ui'
export function WorksheetField({ path }: { path: string }) {
  const { value, setValue } = useField<string>({ path })
  return (
    <label>
      Worksheet PDF (up to 2 MB) {value && ' · File attached'}
      <input
        type="file"
        accept="application/pdf"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          if (file.size > 2000000 || (await file.slice(0, 5).text()) !== '%PDF-') {
            e.target.value = ''
            window.alert('Choose a PDF up to 2 MB.')
            return
          }
          const reader = new FileReader()
          reader.onload = () => setValue(String(reader.result).split(',')[1])
          reader.readAsDataURL(file)
        }}
      />
    </label>
  )
}
