'use client'

import { Button, useForm, useFormFields } from '@payloadcms/ui'

export function GroupRecipients({
  groups,
  approvedIds,
}: {
  approvedIds: string[]
  groups: { name: string; ids: string[] }[]
}) {
  const { dispatchFields, setModified } = useForm()
  const value = useFormFields(([fields]) => fields.students?.value)
  const selected = new Set<string>(Array.isArray(value) ? value : [])
  return (
    <fieldset style={{ marginBottom: '1rem', border: '1px solid var(--theme-elevation-150)' }}>
      <legend>Training groups</legend>
      <p>
        {groups.length
          ? 'Add current members of one or more training groups. Future membership changes will leave this list unchanged.'
          : 'Assign training groups in Users, or choose individual students below.'}
      </p>
      {groups.map(({ name, ids }) => {
        const count = ids.filter((id) => !selected.has(id)).length
        return (
          <Button
            key={name}
            type="button"
            buttonStyle="secondary"
            disabled={!count}
            onClick={() => {
              dispatchFields({
                type: 'UPDATE',
                path: 'students',
                value: [...new Set([...selected, ...ids])],
              })
              setModified(true)
            }}
          >
            {name} ({ids.length}) {count ? ' + Add ' + count : ' added'}
          </Button>
        )
      })}
      <p>
        {selected.size} selected · {approvedIds.filter((id) => selected.has(id)).length} approved to
        read now. Review recipients before saving.
      </p>
    </fieldset>
  )
}
