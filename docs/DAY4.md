# Day 4 | Access to a company
Use the Day 3 EPTMS folder. Stop Nodemon. Check git status, save your edits, then merge backend and docs into the project root. No previous files are replaced by extraction. Your Day 2 test fix stays in place.

## Learn first (60 min)
Read the simple English guide. In Workbench run the first query in docs/day4.sql. You can see why Asha has two roles. Next read the SQL in the migration, without running it by hand. The migration adds invitations and a revision counter. invited_by is the ID of the original sender. It is kept for history. The service rechecks that person's current membership before accepting.
    
Here is the SQL idea behind one-time use. The ? values come from the backend. This is a teaching example, not a Workbench command.
    
    UPDATE invitations SET accepted_at = NOW()
    WHERE id = ? AND org_id = ? AND accepted_at IS NULL
      AND revoked_at IS NULL AND expires_at > NOW();

In organizations.service.js find accept(). Prisma updateMany returns a count. A count of one lets the transaction insert the membership. A count of zero means the code cannot be used. Throwing an error rolls back both writes. In organizations.repository.js, write() increments revision to lock one company row before a change. That serializes role changes and invitation checks in that company. Every future membership writer must use the same rule. This simple choice can limit throughput for very busy companies.

## Integrate (120 min)
In backend/.env keep your Day 3 values. For local tests only add this line and keep NODE_ENV=development.

    INVITE_DELIVERY=local

Run from the EPTMS root, one line at a time. Stop if a command fails.

    Set-Location backend
    git check-ignore .env
    node integrate-day4.js
    npx prisma format
    npx prisma validate
    npx prisma generate
    npx prisma migrate deploy
    npx prisma migrate status

The installer adds the Prisma relation, new model, revision field and router registration. Check git diff. It needs the Day 3 default router export. Keep Prisma 6.19.3. Do not run a reset or seed again. You should see invitations in Workbench.

## Trace a request
All paths use /api/v1/organizations and a Bearer access token from Day 3.
- POST / with name and slug creates the company and its first OWNER in one nested write. GET / lists your own memberships.
- GET /:orgId/members runs authenticate, requireMembership and members. It returns names, IDs and roles. A nonmember gets 404. A missing or invalid login gets 401.
- POST /:orgId/invitations accepts email and role. Owners can invite ADMIN, MANAGER or MEMBER. Admins can invite MEMBER only. Managers and members cannot invite. Only one pending invite per company and email is kept valid. The code expires after 24 hours.
- POST /invitations/accept accepts only token. The signed-in email must match. The role comes from the saved invitation. A wrong account, expiry, replay or replaced code gives 400.
- PATCH /:orgId/members/:userId/role accepts role. Only the owner can change non-owner roles. Ownership is fixed for this MVP. Any role change cancels pending invitations sent by that member.

## Test (30 min)
    node tests/day2.js
    node tests/day3.js
    node tests/day4.js
    npm run dev

The automated Day 4 test uses three temporary accounts and cleans up its own records. The Postman demo leaves its two users and company in the development database. Run the imported Day4.postman_collection.json requests manually in order. Request 1 generates new account data each time. Request 8 creates the invitation. Read data.id and find the matching file in your Windows home folder.

    Get-ChildItem "$HOME\.eptms-inbox" | Sort-Object LastWriteTime -Descending

Open the matching .txt in an editor. Copy only the code. In request 9 replace PASTE_CODE_HERE in Body > raw. Send it as the guest. Do not save or share the token. The next request should list both members. Finish before the 15-minute JWT expires. If needed, repeat the relevant login request. If cookies belong to the second login, the collection still uses separate access JWTs. The last request clears the collection variables. Avoid exporting populated requests or variables.

The local inbox simulates delivery on one trusted computer. Anyone using that OS account can read the codes. It does not prove real mailbox ownership. For optional real delivery, install nodemailer in backend, set INVITE_DELIVERY=email and configure SMTP_URL (smtps://...) and INVITE_FROM privately. Use test addresses you control. The email path was not tested. No frontend link is required. If delivery fails the invitation is revoked. Resending replaces the previous code. Never include codes in URLs or logs. Do not expose the development server publicly.

## Revision and Git (30 min)
Write a query to count members of your new organization before and after acceptance. Compare with docs/day4.sql. Try changing the guest's role while signed in as the guest. Explain the 403 response. See the revision PDF for interview answers.

Stop Nodemon and run from backend. Review the staged files before committing. If you chose SMTP, also stage the npm manifests.

    Set-Location ..
    git add -- backend/integrate-day4.js backend/prisma/schema.prisma backend/prisma/migrations/202612280001_organizations backend/src/routes/index.js backend/src/modules/organizations backend/tests/day4.js docs/DAY4.md docs/day4.sql docs/Day4.postman_collection.json
    git --no-pager diff --cached --stat
    git --no-pager diff --cached
    git commit -m "feat: enforce organization roles and single-use invitations"
    git push
