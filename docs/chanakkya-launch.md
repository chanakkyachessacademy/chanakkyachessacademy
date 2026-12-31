# Chanakkya Chess Academy launch review

31 December 2026

## Decision

The local release candidate uses the academy domain and a local database. Staging has not been verified. Hold production sign-off until the academy and deployment owner complete the checks below. The live public API returned no published coaches or achievements during review.

## Deployment owner

1. Confirm the deployment belongs to Chanakkya Chess Academy and serves www.chanakkyachessacademy.in. Confirm the production database, storage bucket, public media URL, application secrets and sending domain all belong to this academy. Use Node.js 22 or later within the supported project range.
2. Back up the database and media. Verify a restore in isolation. Record the previous deployment and confirm that the production seed endpoints and demo logins are disabled.
3. Review existing content, including unpublished entries. Run the academy seed only on the intended database with persistent media storage configured. Never run the demo seeds in production.
4. Verify an authorised administrator can sign in, change their password and sign back in. Use the bootstrap command only for a new database without administrators. It requires a unique password of at least 16 characters. Remove bootstrap secrets after provisioning.
5. Check a permitted upload survives redeployment. Verify role isolation, trial delivery, email delivery, classroom access and sandbox payment reconciliation on staging. Keep real student data out of staging.
6. After deployment run the read-only public checks with npm run test:prod. Check robots.txt and sitemap.xml, submit the sitemap in the academy's Search Console property and inspect the public course and contact URLs. Review server errors and pending jobs.
7. Roll back to the previous working deployment if access restrictions fail, uploads disappear or key pages return errors. Pause affected writes and compare records with the backup before any data recovery.

## Academy administrator

Confirm the coach profiles and gallery photos are approved for publication. Verify the displayed branch details, fees, contact channels and trial inbox. Keep the private handover file outside the repository.
