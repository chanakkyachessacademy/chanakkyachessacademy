/**
 * Utility to extract and translate Payload CMS validation & auth errors into
 * clean, human-friendly messages and field-level error mappings.
 *
 * Reference: breakoutex-ai-mobile/lib/api.ts & breakoutex-ai-mobile/src/context/AuthContext.tsx
 */

export interface ParsedFormErrors {
  generalMessage: string
  fieldErrors: Record<string, string>
}

/**
 * Humanizes raw technical error strings from Payload CMS into polite user guidance.
 */
export function humanizeErrorMessage(rawMsg: string, fieldName?: string): string {
  if (!rawMsg) return 'Something went wrong. Please check your information and try again.'

  const lower = rawMsg.toLowerCase()

  // 1. Email Errors
  if (
    lower.includes('already exists') ||
    lower.includes('already in use') ||
    lower.includes('already registered') ||
    lower.includes('duplicate key') ||
    lower.includes('duplicate') ||
    lower.includes('unique') ||
    lower.includes('e11000') ||
    lower.includes('409')
  ) {
    return 'This email address is already registered. Please sign in or use another email.'
  }

  if (fieldName === 'email' && lower.includes('required')) {
    return 'Email address is required.'
  }

  // 2. Password Errors
  if (lower.includes('email or password provided is incorrect') || lower.includes('invalid email or password')) {
    return 'Incorrect email or password. Please double-check your credentials.'
  }

  if (lower.includes('locked') || lower.includes('too many failed attempts') || lower.includes('locktime')) {
    return 'Your account is temporarily locked due to multiple failed login attempts. Please wait 15 minutes before trying again.'
  }

  if (fieldName === 'password' && (lower.includes('short') || lower.includes('length'))) {
    return 'Password must be at least 6 characters long.'
  }

  if (lower.includes('passwords do not match')) {
    return 'Passwords do not match. Please ensure both passwords are identical.'
  }

  if (fieldName === 'password' && lower.includes('required')) {
    return 'Password is required.'
  }

  // 3. Name Errors
  if (lower.includes('invalid: name') || (fieldName === 'name' && lower.includes('required'))) {
    return 'Please enter your full name.'
  }

  // 4. Clean up generic "The following field is invalid: X"
  if (lower.startsWith('the following field is invalid:')) {
    const field = rawMsg.split(':')[1]?.trim() || ''
    if (field.toLowerCase() === 'email') {
      return 'This email address is already registered. Please sign in or use another email.'
    }
    if (field.toLowerCase() === 'password') {
      return 'Please enter a valid password (at least 6 characters).'
    }
    return `Please enter a valid ${field}.`
  }

  if (lower.includes('invalid: email') || lower.includes('invalid email') || (fieldName === 'email' && lower.includes('invalid'))) {
    return 'This email address is already registered. Please sign in or use another email.'
  }

  return rawMsg
}

/**
 * Parses response JSON from Payload CMS endpoints (/api/users, /api/users/login, etc.)
 */
export function parsePayloadError(errorData: any, fallbackMessage = 'An error occurred. Please try again.'): ParsedFormErrors {
  const fieldErrors: Record<string, string> = {}
  let generalMessage = ''

  if (!errorData) {
    return { generalMessage: fallbackMessage, fieldErrors }
  }

  // Check Payload standard error formats
  // 1. Array of errors in `errorData.errors`
  if (Array.isArray(errorData.errors) && errorData.errors.length > 0) {
    const firstErr = errorData.errors[0]
    const rootMessage = firstErr?.message || ''

    // Deep field-level validation errors in `firstErr.data`
    const deepData = firstErr?.data
    if (Array.isArray(deepData)) {
      for (const item of deepData) {
        if (item?.field) {
          fieldErrors[item.field] = humanizeErrorMessage(item.message || '', item.field)
        }
      }
    } else if (Array.isArray(deepData?.errors)) {
      for (const item of deepData.errors) {
        if (item?.field) {
          fieldErrors[item.field] = humanizeErrorMessage(item.message || '', item.field)
        }
      }
    }

    const lowerRoot = rootMessage.toLowerCase()
    const isCredentialMismatch =
      lowerRoot.includes('email or password provided is incorrect') ||
      lowerRoot.includes('invalid email or password') ||
      lowerRoot.includes('locked') ||
      lowerRoot.includes('too many failed attempts') ||
      lowerRoot.includes('locktime')

    // If no deep field error was mapped, inspect rootMessage only for dedicated single-field errors
    // (Never attach generic credential mismatches to individual input fields to prevent duplicate error displays)
    if (Object.keys(fieldErrors).length === 0 && rootMessage && !isCredentialMismatch) {
      if (
        lowerRoot.includes('invalid: email') ||
        lowerRoot.includes('invalid email') ||
        lowerRoot.includes('already exists') ||
        lowerRoot.includes('already in use') ||
        lowerRoot.includes('already registered') ||
        lowerRoot.includes('unique') ||
        lowerRoot.includes('duplicate')
      ) {
        fieldErrors.email = humanizeErrorMessage(rootMessage, 'email')
      } else if (lowerRoot.includes('invalid: password') || lowerRoot.includes('short')) {
        fieldErrors.password = humanizeErrorMessage(rootMessage, 'password')
      } else if (lowerRoot.includes('invalid: name')) {
        fieldErrors.name = humanizeErrorMessage(rootMessage, 'name')
      }
    }

    generalMessage = humanizeErrorMessage(rootMessage || fallbackMessage)
  } else if (typeof errorData.message === 'string') {
    generalMessage = humanizeErrorMessage(errorData.message)
    const lowerMsg = errorData.message.toLowerCase()
    const isCred = lowerMsg.includes('email or password') || lowerMsg.includes('invalid email or password')
    if (!isCred && (lowerMsg.includes('invalid: email') || lowerMsg.includes('already exists') || lowerMsg.includes('already registered') || lowerMsg.includes('unique') || lowerMsg.includes('duplicate'))) {
      fieldErrors.email = generalMessage
    }
  } else if (typeof errorData.error === 'string') {
    generalMessage = humanizeErrorMessage(errorData.error)
    const lowerMsg = errorData.error.toLowerCase()
    const isCred = lowerMsg.includes('email or password') || lowerMsg.includes('invalid email or password')
    if (!isCred && (lowerMsg.includes('invalid: email') || lowerMsg.includes('already exists') || lowerMsg.includes('already registered') || lowerMsg.includes('unique') || lowerMsg.includes('duplicate'))) {
      fieldErrors.email = generalMessage
    }
  } else {
    generalMessage = fallbackMessage
  }

  return { generalMessage, fieldErrors }
}
