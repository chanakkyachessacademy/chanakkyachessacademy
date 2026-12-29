'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { feeReminderStages, feeTemplateBody, feeTemplateSample, renderFeeTemplate, type FeeReminderStage } from '@/lib/academy/whatsapp-fee-format'
import styles from './whatsapp-fee-admin.module.css'

const endpoint = '/api/academy/whatsapp-fees'
type Settings = { enabled: boolean; templateName: string; templateLanguage: string } & Record<FeeReminderStage, boolean>
type State = { settings: Settings; mode: 'unconfigured' | 'simulation' | 'live'; testVerified: boolean; staffNumber: string | null;
  history: { page: number; totalPages: number; docs: Array<{ id: string; studentName: string; feeTitle: string; stage: string;
    maskedNumber: string; scheduledFor: string; status: string; mode: string; detail?: string }> } }

const statusLabels: Record<string, string> = {
  sending: 'Submitting', accepted: 'Accepted by Meta', sent: 'Sent', delivered: 'Delivered', read: 'Read',
  failed: 'Failed', uncertain: 'Needs review', simulated: 'Simulated', skipped: 'Skipped',
}

export function WhatsAppFeeAdmin() {
  const [state, setState] = useState<State | null>(null)
  const [settings, setSettings] = useState<Settings | null>(null)
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null)
  const [connection, setConnection] = useState('')

  const load = useCallback(async (q = '', page = 1, reset = false) => {
    try {
      const response = await fetch(`${endpoint}?${new URLSearchParams({ q, page: String(page) })}`, { cache: 'no-store' })
      if (!response.ok) throw new Error()
      const data: State = await response.json()
      setState(data)
      setSettings(previous => reset || !previous ? data.settings : previous)
    } catch {
      setFeedback({ message: 'Could not load WhatsApp fee reminders. Try again.', error: true })
    }
  }, [])

  useEffect(() => { void load() }, [load])

  async function submit(action: 'save' | 'check' | 'test') {
    setBusy(true)
    setFeedback(null)
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...(action === 'save' ? settings : {}) }) })
      const result: { message: string } = await response.json()
      setFeedback({ message: result.message, error: !response.ok })
      if (action === 'check') setConnection(result.message)
      if (action === 'save' && response.ok) setConnection('')
      if (response.ok || action === 'test') await load(appliedSearch, state?.history.page, action === 'save')
    } catch {
      setFeedback({ message: 'The request could not be completed. Refresh history before retrying a test send.', error: true })
    } finally {
      setBusy(false)
    }
  }

  function searchHistory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAppliedSearch(search.trim())
    void load(search.trim())
  }

  const templateChanged = settings && state && (settings.templateName !== state.settings.templateName ||
    settings.templateLanguage !== state.settings.templateLanguage)

  return <div className={styles.page}>
    <header>
      <h1>WhatsApp Fee Reminders</h1>
      <p>Send outstanding fee reminders to students’ approved billing contacts.</p>
    </header>
    <div aria-live="polite" className={styles.feedback}>
      {feedback && <p role={feedback.error ? 'alert' : 'status'} className={feedback.error ? styles.error : undefined}>{feedback.message}</p>}
    </div>
    {!state || !settings ? <button type="button" onClick={() => void load()}>Reload reminders</button> : <>
      <div className={styles.setup}>
        <form className={styles.card} onSubmit={event => { event.preventDefault(); void submit('save') }}>
          <h2>Settings</h2>
          <label className={styles.check}><input type="checkbox" role="switch" checked={settings.enabled}
            onChange={event => setSettings({ ...settings, enabled: event.target.checked })} /> Enable automatic reminders</label>
          <p>{state.settings.enabled ? 'Automatic reminders are on.' : 'Automatic reminders are off.'} The daily job runs at 8:30 a.m. IST.</p>
          <fieldset>
            <legend>When to remind</legend>
            {feeReminderStages.map(stage => <label className={styles.check} key={stage.id}>
              <input type="checkbox" checked={settings[stage.id]} onChange={event => setSettings({ ...settings, [stage.id]: event.target.checked })} />
              {stage.label}
            </label>)}
          </fieldset>
          <label>Template name<input type="text" value={settings.templateName} required maxLength={100} pattern="[a-z0-9_]+"
            onChange={event => setSettings({ ...settings, templateName: event.target.value })} /></label>
          <label>Template language code<input type="text" value={settings.templateLanguage} required maxLength={7} placeholder="en"
            onChange={event => setSettings({ ...settings, templateLanguage: event.target.value })} /></label>
          <button disabled={busy} type="submit">Save settings</button>
        </form>
        <section className={styles.card} aria-labelledby="whatsapp-provider-title">
          <h2 id="whatsapp-provider-title">Connection and test</h2>
          <p>{state.mode === 'simulation' ? 'Simulation mode. Messages stay in this demo.' : state.mode === 'live' ?
            'Meta credentials are configured.' : 'Meta credentials are needed. Ask your site administrator to configure them on the server.'}</p>
          {connection && connection !== feedback?.message && <p>{connection}</p>}
          {state.staffNumber && <p>Staff test number ending in {state.staffNumber.slice(-4)}.</p>}
          <p>{state.mode === 'simulation'
            ? state.testVerified ? 'Template test simulated. No message was delivered.' : 'Simulate a test before enabling reminders.'
            : state.testVerified ? 'Test delivery verified for the saved template.' : 'Verify a test delivery before switching on automatic reminders.'}</p>
          {templateChanged && <p>Save the template settings before checking the connection or sending a test.</p>}
          <div className={styles.actions}>
            <button type="button" disabled={busy || Boolean(templateChanged)} onClick={() => void submit('check')}>Check connection</button>
            <button type="button" disabled={busy || Boolean(templateChanged) || !state.staffNumber} onClick={() => void submit('test')}>Send test message</button>
          </div>
          <h3>Message preview</h3>
          <blockquote>{renderFeeTemplate(feeTemplateSample)}</blockquote>
          <details><summary>Template setup in WhatsApp Manager</summary>
            <p>Create a Utility template with a text body and five positional variables. Use the body below and wait for approval before sending a test.</p>
            <p>{feeTemplateBody}</p>
          </details>
          {state.mode === 'unconfigured' && <details><summary>Server setup</summary>
            <p>Configure the Meta access token, Business account ID, sender phone number ID, app secret, webhook verification token, and staff test number in the server environment.</p>
            <p>Register <code>/api/webhooks/whatsapp</code> on this site as the Meta callback and subscribe to message events.</p>
          </details>}
        </section>
      </div>
      <section className={styles.card} aria-labelledby="whatsapp-history-title">
        <h2 id="whatsapp-history-title">Delivery history</h2>
        <form className={styles.actions} onSubmit={searchHistory} role="search" aria-label="Reminder history">
          <label>Search by student or fee<input type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
          <button type="submit">Search</button>
          <button type="button" onClick={() => void load(appliedSearch, state.history.page)}>Refresh history</button>
        </form>
        {!state.history.docs.length ? <p>{appliedSearch ? 'No reminders match this search.' : 'No reminders yet. Send a test message to see it here.'}</p> :
          <div className={styles.history} role="region" aria-label="Reminder results" tabIndex={0}>
            <table>
              <thead><tr>{['Student', 'Fee', 'Number', 'Stage', 'Date', 'Status'].map(title => <th key={title} scope="col">{title}</th>)}</tr></thead>
              <tbody>{state.history.docs.map(row => <tr key={row.id}>
                <td>{row.studentName}</td><td>{row.feeTitle}</td><td>{row.maskedNumber}</td>
                <td>{feeReminderStages.find(stage => stage.id === row.stage)?.label || 'Test message'}</td>
                <td>{row.scheduledFor}</td><td>{statusLabels[row.status] || row.status}{row.detail && <small>{row.detail}</small>}</td>
              </tr>)}</tbody>
            </table>
          </div>}
        {state.history.totalPages > 1 && <div className={styles.actions}>
          <button type="button" disabled={state.history.page <= 1} onClick={() => void load(appliedSearch, state.history.page - 1)}>Previous page</button>
          <span>Page {state.history.page} of {state.history.totalPages}</span>
          <button type="button" disabled={state.history.page >= state.history.totalPages} onClick={() => void load(appliedSearch, state.history.page + 1)}>Next page</button>
        </div>}
      </section>
    </>}
  </div>
}
