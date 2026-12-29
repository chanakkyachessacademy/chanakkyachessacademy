import type { GlobalAfterChangeHook } from 'payload'

import { revalidateTag } from 'next/cache'

export const revalidateFooter: GlobalAfterChangeHook = ({ doc, req: { payload, context } }) => {
  if (!context.disableRevalidate) {
    payload.logger.info(`Revalidating footer`)

    try {
      revalidateTag('global_footer', { expire: 0 })
    } catch {
      // Revalidation is not available outside of Next.js request context (e.g. CLI scripts)
    }
  }

  return doc
}
