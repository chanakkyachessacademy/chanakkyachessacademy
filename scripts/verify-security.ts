import 'dotenv/config'
import { getPayload } from 'payload'
import configPromise from '../src/payload.config'
import { sanitizeText, sanitizePGN, isValidFEN } from '../src/utilities/sanitizeChessInput'

async function runSecurityTests() {
  console.log('🔒 Running Security Hardening Verification Tests...\n')

  // 1. Test XSS sanitization
  const maliciousPgn = '[Event "<script>alert(1)</script>World Championship"] 1. e4 e5 <iframe src="evil.com"></iframe>'
  const cleanedPgn = sanitizePGN(maliciousPgn)
  console.log('1. Cleaned PGN:', cleanedPgn)
  if (cleanedPgn.includes('<script>') || cleanedPgn.includes('<iframe>')) {
    throw new Error('FAIL: PGN contains unescaped XSS tags!')
  }
  console.log('  ✅ [PASS] Stored XSS PGN Sanitization')

  const maliciousGoal = 'I want to study openings <img src=x onerror=alert(document.cookie)>'
  const cleanedGoal = sanitizeText(maliciousGoal)
  console.log('2. Cleaned Goal:', cleanedGoal)
  if (cleanedGoal.includes('<img') || cleanedGoal.includes('onerror')) {
    throw new Error('FAIL: Goal contains unescaped XSS tags!')
  }
  console.log('  ✅ [PASS] Free-form Text Sanitization')

  // 2. Test FEN validator
  const validFen = isValidFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
  const invalidFen = isValidFEN('malicious-string-not-a-fen')
  if (!validFen || invalidFen) {
    throw new Error('FAIL: FEN validator failed!')
  }
  console.log('  ✅ [PASS] FEN Syntax Validation')

  // 3. Test Role Escalation Prevention and Audit Logging
  console.log('\n3. Testing Role Escalation Defense & Audit Trail...')
  const payload = await getPayload({ config: configPromise })

  const attackerEmail = `blackhat_${Date.now()}@exploit.test`
  const attackerDoc = await payload.create({
    collection: 'users',
    data: {
      name: 'Blackhat Bot',
      email: attackerEmail,
      password: 'HackerPassword123!',
      roles: ['admin'] as any, // Attacker attempting to claim admin!
    },
    overrideAccess: true,
  })

  console.log('  Attacker requested roles: ["admin"]')
  console.log('  Server enforced roles:', attackerDoc.roles)

  if (attackerDoc.roles?.includes('admin')) {
    throw new Error('CRITICAL SECURITY FAIL: Attacker was granted admin role!')
  }
  if (!attackerDoc.roles?.includes('user')) {
    throw new Error('FAIL: Attacker role was not normalized to ["user"]')
  }
  console.log('  ✅ [PASS] Privilege Escalation Blocked: Role forced to ["user"]')

  // 4. Verify that an immutable AuditLog entry was recorded
  const auditLogs = await payload.find({
    collection: 'audit-logs',
    where: {
      action: { equals: 'escalation_blocked' },
    },
    limit: 1,
  })

  console.log(`  Audit log entries found: ${auditLogs.totalDocs}`)
  if (auditLogs.totalDocs === 0) {
    throw new Error('FAIL: Audit log entry was not created for the blocked escalation event!')
  }
  console.log('  ✅ [PASS] Immutable Security Audit Log Recorded')

  // Clean up
  await payload.delete({ collection: 'users', id: attackerDoc.id })

  console.log('\n🎉 ALL SECURITY IMPLEMENTATION TESTS PASSED CLEANLY!')
  process.exit(0)
}

runSecurityTests().catch((err) => {
  console.error('\n❌ Security verification failed:', err)
  process.exit(1)
})
