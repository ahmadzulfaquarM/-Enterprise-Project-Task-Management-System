import {readFileSync,writeFileSync} from "node:fs";
const schemaFile="prisma/schema.prisma", routeFile="src/routes/index.js";
let schema=readFileSync(schemaFile,"utf8"), routes=readFileSync(routeFile,"utf8");
if (!schema.includes("model Session") || !routes.includes("auth.routes.js"))
  throw Error("Run from the Day 3 backend. Check schema and auth routes.");
if (!schema.includes("model Invitation {")) {
  if (!/model Organization\s*\{/.test(schema)) throw Error("Organization missing");
  schema=schema.replace(/model Organization\s*\{/,m=>m+
    '\n  invitations Invitation[]\n  revision Int @default(0)');
  schema+=`
model Invitation {
  id String @id @db.Char(36)
  orgId Int @map("org_id")
  email String @db.VarChar(191)
  invitedBy Int @map("invited_by")
  role Role
  tokenHash String @unique @map("token_hash") @db.Char(64)
  expiresAt DateTime @map("expires_at")
  acceptedAt DateTime? @map("accepted_at")
  revokedAt DateTime? @map("revoked_at")
  createdAt DateTime @default(now()) @map("created_at")
  organization Organization @relation(fields:[orgId],references:[id],onDelete:Cascade)
  @@index([orgId,email])
  @@map("invitations")
}
`;
}
if(!routes.includes("organizations.routes.js")){
  if(!/export\s+default\s+router\b/.test(routes)) throw Error("Expected default router export");
  routes='import orgRoutes from "../modules/organizations/organizations.routes.js";\n'+
    routes.replace(/export\s+default\s+router\b/,m=>'router.use("/organizations", orgRoutes);\n'+m);
}
for (const [file,value] of [[schemaFile,schema],[routeFile,routes]])
  if (readFileSync(file,"utf8")!==value) writeFileSync(file,value);
console.log("Day 4 schema and routes installed. Run Prisma commands from docs/DAY4.md.");
