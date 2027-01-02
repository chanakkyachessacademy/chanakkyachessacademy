import { worksheetScope } from '@/lib/worksheet'
import type { User } from '@/payload-types'
import { describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { fireEvent, render } from '@testing-library/react'
import type { PayloadRequest } from 'payload'
import { Worksheets } from '@/collections/Worksheets'
import { GroupRecipients } from '@/components/GroupRecipients'
import { Library } from '@/app/(staff)/coach/(panel)/pdf-library/library'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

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

  it('lets coaches preview the library without access to original files', async () => {
    const coach = { id: 'c', roles: ['coach'] } as User
    expect(worksheetScope(coach)).toEqual({})
    expect(await read(coach)).toBe(false)
  })

  it('selects only new group recipients and clears them when switching to upload', () => {
    const view = render(
      createElement(Library, {
        materials: [{ id: 'sheet', title: 'Forks', assigned: ['one'] }],
        students: ['one', 'two', 'three'].map((id) => ({
          id,
          name: id,
          approved: id !== 'three',
          groups: ['Tactics'],
        })),
      }),
    )
    fireEvent.click(view.getByRole('button', { name: /Tactics/ }))
    expect(view.getByText(/2 selected · 1 approved/)).toBeTruthy()
    expect(view.getByRole('checkbox', { name: /one/ }).hasAttribute('disabled')).toBe(true)
    fireEvent.click(view.getByRole('button', { name: 'Upload PDF' }))
    expect(view.getByText(/0 selected/)).toBeTruthy()
    expect(view.getByRole('button', { name: 'Save to library' })).toBeTruthy()
    view.unmount()
  })

  it('restricts approved students to their own materials and lets admins manage all', async () => {
    const student = { id: 's', roles: ['user'], worksheetApproved: true } as User
    expect(await read(student)).toBe(false)
    expect(worksheetScope({ ...student, worksheetApproved: false })).toBeNull()
    expect(worksheetScope(student)).toEqual({
      students: { in: ['s'] },
    })
    expect(await read({ id: 'admin', roles: ['admin'] })).toBe(true)
  })

  it('keeps direct recipients and adds overlapping members once', () => {
    const view = render(
      createElement(GroupRecipients, {
        approvedIds: ['shared'],
        groups: [{ name: 'Beginners', ids: ['shared', 'new'] }],
      }),
    )
    expect(view.getByText(/1 approved/)).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: /Beginners/ }))
    expect(form.dispatchFields).toHaveBeenCalledWith({
      type: 'UPDATE',
      path: 'students',
      value: ['direct', 'shared', 'new'],
    })
    view.unmount()
  })
})
