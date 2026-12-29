import { describe, it, expect, vi } from 'vitest'
import { requestGemini } from '../../src/lib/ai/gemini-request'

describe('Gemini availability', () => {
  it('recovers from one 503 before returning a successful response', async () => {
    const request = vi.fn().mockResolvedValueOnce(new Response(null, { status: 503, headers: { 'retry-after': '0' } }))
      .mockResolvedValueOnce(new Response('complete'))
    expect(await (await requestGemini(request)).text()).toBe('complete')
    expect(request).toHaveBeenCalledTimes(2)
  })
  it('preserves the final outage and bounds retries', async () => {
    const request = vi.fn().mockImplementation(() => new Response(null, {status:503,headers:{'retry-after':'0'}}))
    expect((await requestGemini(request)).status).toBe(503)
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('retries a failed connection once without adding a second retry for an outage', async () => {
    const request = vi.fn().mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(new Response(null, { status: 503, headers: { 'retry-after': '0' } }))
    expect((await requestGemini(request)).status).toBe(503)
    expect(request).toHaveBeenCalledTimes(2)
  })
})
