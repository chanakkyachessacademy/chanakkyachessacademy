/** Retry one transient connection or provider error. */
export async function requestGemini(request: () => Promise<Response>) {
  let response: Response
  try {
    response = await request()
  } catch (error) {
    // Fetch rejects with a TypeError when the connection fails before receiving a response.
    if (!(error instanceof TypeError)) throw error
    return request()
  }
  if (response.status !== 503) return response
  const retryAfter = response.headers.get('retry-after')
  const seconds = retryAfter === null ? 1 : Number(retryAfter)
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > 5) return response
  await response.body?.cancel()
  await new Promise(resolve => setTimeout(resolve, seconds * 1000))
  return request()
}
