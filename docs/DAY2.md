# Day 2 | Add MySQL to the Day 1 backend
Use the existing EPTMS folder. Stop Nodemon. Copy the extracted backend and docs directories into EPTMS, merging folders. No Day 1 files are supplied for replacement. Start from a clean Day 1 commit. No root .env is needed.

## 1. Read the SQL first
Open backend/prisma/migrations/202612250001_core/migration.sql in VS Code. Read, do not execute manually. Prisma deploy will apply it once. Compare the table names with @@map in schema.prisma. The @map attributes translate orgId to org_id. The two compound foreign keys in tasks prevent references across organizations. A nullable assignee permits a task without an owner. RESTRICT means reassign tasks before removing a membership. A membership does not grant project access by itself. API permission checks come later.

## 2. Configure the existing backend
From the EPTMS root in PowerShell run each command separately. Stop at errors.
```
Set-Location backend
npm install --save-exact @prisma/client@6.19.3
npm install --save-dev --save-exact prisma@6.19.3
node integrate-day2.js
```
The script adds one import and one router registration to src/routes/index.js and appends a placeholder to .env.example. It leaves .env alone. Review git diff. For a customized router, manually import databaseRoutes from "./database.routes.js" and add router.use("/", databaseRoutes) before exporting your router. Add a placeholder to .env.example if needed.

In backend/.env keep PORT, NODE_ENV=development and CLIENT_URL. Add one line using your actual local MySQL credentials and port. Use a local account authorized for eptms_dev, with table creation and alteration rights during migration. Percent-encode URL special characters in the password (e.g. @ becomes %40). Keep credentials out of Git and screenshots.
```
DATABASE_URL="mysql://USER:PASSWORD@127.0.0.1:3306/eptms_dev"
```
Check that the database is the empty eptms_dev you selected in Workbench. Workbench and Prisma are separate connections. An existing PowerShell DATABASE_URL can override .env. Use Test-Path Env:DATABASE_URL to check without displaying it.

## 3. Build and verify
```
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npx prisma migrate status
node prisma/seed.js
node tests/day2.js
npm run dev
```
Validate checks the schema. Generate builds the JS client. Deploy applies the supplied migration. Status checks applied migration history. The development seed uses one transaction and skips existing demo organizations. It does not reset data. Tests assume the original sample data. They compare a bound SQL query with findMany, then attempt two invalid inserts inside transactions that roll back. Expect two PASS lines. If the checks fail, inspect the error before editing any rows.

Open docs/day2.sql in Workbench and execute after seeding. Expect 5 business tables plus _prisma_migrations, 3 users, 2 organizations, 4 memberships, 2 projects and 3 tasks. Import docs/Day2.postman_collection.json in Postman. Run both GET requests. The new /api/v1/ready queries tasks and returns 503 when unavailable. Day 1 /health only checks the HTTP process. No public business records are exposed.

## Troubleshooting
1046 means select eptms_dev in that tab. 1146 means check migration status and schema name. P1000 suggests credentials. P1001 suggests host, port or service. P3005 indicates an existing non-empty schema. Stop and inspect it. Never reset the practice database. If ready returns 404 check the route registration and restart. If 503, verify the backend URL and migrations. Redact all secrets before sharing errors.

## Exercise and Git
Write a query listing only unassigned Atlas tasks. Check for one row, Review mobile layout. Then add the Cedar filter instead and expect zero.
From backend, stop the server and run:
```
Set-Location ..
git add -- backend/package.json backend/package-lock.json backend/.env.example backend/integrate-day2.js backend/prisma backend/src/config/prisma.js backend/src/routes/index.js backend/src/routes/database.routes.js backend/tests/day2.js docs/day2.sql docs/DAY2.md docs/Day2.postman_collection.json
git --no-pager diff --cached --stat
git --no-pager diff --cached
git commit -m "feat: add MySQL schema, Prisma migration and tenant integrity checks"
git push
```
Review the diff for credentials before committing. Use git push only after confirming the Day 1 upstream.
