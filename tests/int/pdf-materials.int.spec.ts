import { describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { fireEvent, render } from '@testing-library/react'
import type { PayloadRequest } from 'payload'
import { Worksheets } from '@/collections/Worksheets'
import { GroupRecipients } from '@/components/GroupRecipients'

const form = vi.hoisted(() => ({ dispatchFields: vi.fn(), setModified: vi.fn() }))
vi.mock('@payloadcms/ui', () => ({
  Button: ({ children, onClick, disabled }: React.ComponentProps<'button'>) =>
    createElement('button', { onClick, disabled }, children),
  useForm: () => form,
  useFormFields: () => ['direct', 'shared'],
}))

describe('PDF materials', () => {
  const read = (user: object | null) =>
    Worksheets.access!.read!({ req: { user } as PayloadRequest })

  it('blocks guests, pending and revoked accounts', async () => {
    expect(await read(null)).toBe(false)
    expect(await read({ id: 's', roles: ['user'] })).toBe(false)
    expect(await read({ id: 's', roles: ['user'], worksheetApproved: false })).toBe(false)
  })

  it('restricts approved students to their own materials and lets admins manage all', async () => {
    expect(await read({ id: 's', roles: ['user'], worksheetApproved: true })).toEqual({
      students: { in: ['s'] },
    })
    expect(await read({ id: 'admin', roles: ['admin'] })).toBe(true)
  })

  it('keeps direct recipients and adds overlapping members once', () => {
    const view = render(
      createElement(GroupRecipients, {
        groups: [{ name: 'Beginners', ids: ['shared', 'new'] }],
      }),
    )
    fireEvent.click(view.getByRole('button', { name: /Beginners/ }))
    expect(form.dispatchFields).toHaveBeenCalledWith({
      type: 'UPDATE',
      path: 'students',
      value: ['direct', 'shared', 'new'],
    })
    view.unmount()
  })
})
