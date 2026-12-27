# EPTMS | Day 3
Start from the working Day 2 project. Stop Nodemon. Run git status before merging and save your changes. Extract the ZIP separately. Copy backend and docs into the EPTMS root. Merge folders, leaving your existing files in place. No .env or replacement package.json is shipped.

## 1. Learn before coding (60 minutes)
Read the preparation PDF from Day 2. Inspect backend/prisma/migrations/202612270001_auth/migration.sql before Prisma. The new column accepts NULL so existing users survive. One user can have many sessions. Deleting a user cascades to their sessions. Session expiry is fixed, even after a refresh.

Read the equivalent SQL for rotate in src/modules/auth/auth.repository.js. Do not run this illustrative statement directly.
```sql
UPDATE sessions SET token_hash = ?
WHERE id = ? AND token_hash = ? AND revoked_at IS NULL AND expires_at > NOW();
```
Prisma uses updateMany and checks count. A unique token digest identifies the old session. The conditional write makes the second simultaneous refresh fail. A lost response after rotation can require another login. Clients should coordinate one refresh at a time.

## 2. Integrate (120 minutes)
From EPTMS in PowerShell, run one command at a time. Stop on errors.
```
Set-Location backend
git check-ignore .env
npm install bcrypt@6 jsonwebtoken@9 cookie-parser@1 express-rate-limit@8
npm install --save-dev supertest@7
node integrate-day3.js
git --no-pager diff -- src/app.js src/routes/index.js prisma/schema.prisma .env.example
npx prisma format
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npx prisma migrate status
```
Confirm git check-ignore prints .env before integration. Keep NODE_ENV=development, CLIENT_URL=http://localhost:5173 and your current DATABASE_URL. The script generates a local signing key only if absent. If an existing JWT_SECRET is empty, remove that empty line and rerun. Keep secrets private. The script expects the Day 1 CORS block and default router export. If it reports a mismatch, inspect those files before continuing. Keep Prisma 6.19.3. No reset or reseed.

## 3. Trace the files
- auth.routes.js validates input using strict schemas, so registration cannot set a role. It requires X-EPTMS: 1 on POST and checks supplied browser origins. Use credentials: "include" in future frontend fetch calls. The in-memory IP limit combines 30 logins and registrations per 15 minutes.
- auth.controller.js sets the refresh cookie. Only the short-lived access JWT enters response data. The cookie is HttpOnly, SameSite Strict and Secure in production. Keep localhost consistent across requests.
- auth.service.js hashes passwords asynchronously at cost 12. It checks UTF-8 byte length before bcrypt. JWT signing includes sub, sid, jti, iat and exp. Verification restricts HS256, issuer and audience. authenticate checks the live session before setting req.user.
- auth.repository.js performs database calls. A random 32-byte refresh credential is stored as a SHA-256 digest. Logout revokes the session identified by the current cookie. For a successful logout, the cookie must be sent. Clearing an absent cookie cannot revoke a server session. Replayed refresh tokens receive 401. There is no session-family replay detection in this MVP.
- No organization role is granted here. Future routes need membership checks after authenticate. Production work includes distributed throttling, HTTPS, email verification, password recovery, expiry cleanup and monitoring. Do not log passwords, cookies, authorization headers or token bodies.

## 4. Verify (30 minutes)
```
node tests/day2.js
node tests/day3.js
npm run dev
```
Use the original Day 2 seed data. Day 3 tests create and delete a unique temporary account with its sessions. Import docs/Day3.postman_collection.json. Run in order with cookies enabled. The collection creates random temporary credentials. Postman registrations remain in eptms_dev. Avoid exporting saved variable values. Run docs/day3.sql in Workbench after login, refresh and logout. Do not display password hashes.
If Prisma reports EPERM during generation, stop the project server and retry. A 403 suggests a missing custom header or a mismatched Origin. For 401 at refresh, log in again and verify the cookie jar and host. For 429 wait for the limiter window. Do not reset MySQL.

## 5. Review (30 minutes)
Exercise: Log in twice in two independent cookie jars. Log out in one and predict which /me call still succeeds. Explain why the JWT signature alone cannot detect that logout.
From backend, stop the server. Review before committing. Keep .env and any private Postman values out of Git.
```
Set-Location ..
git add -- backend/package.json backend/package-lock.json backend/.env.example backend/integrate-day3.js backend/src/app.js backend/src/routes/index.js backend/src/modules/auth backend/prisma/schema.prisma backend/prisma/migrations/202612270001_auth backend/tests/day3.js docs/DAY3.md docs/day3.sql docs/Day3.postman_collection.json
git --no-pager diff --cached --stat
git --no-pager diff --cached
git commit -m "feat: add JWT authentication and rotating database sessions"
git push
```
