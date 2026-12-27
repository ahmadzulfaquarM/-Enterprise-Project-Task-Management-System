import { readFileSync,writeFileSync,appendFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
const read = path => readFileSync(path,'utf8');
let schema = read('prisma/schema.prisma');
let routes = read('src/routes/index.js');
let app = read('src/app.js');
const env = read('.env'), example = read('.env.example');
function patch(src, pattern, replacement, label) {
  if (!pattern.test(src)) throw Error('Unexpected Day 2 structure in '+label+'. No files written.');
  return src.replace(pattern,replacement);
}
if (!schema.includes('model Session {')) {
  schema = patch(schema,/model User\s*\{/, m=>m+'\n  passwordHash String? @map("password_hash") @db.VarChar(60)\n  sessions Session[]','User');
  schema += `
model Session {
  id String @id @db.Char(36)
  userId Int @map("user_id")
  tokenHash String @unique @map("token_hash") @db.Char(64)
  createdAt DateTime @default(now()) @map("created_at")
  expiresAt DateTime @map("expires_at")
  revokedAt DateTime? @map("revoked_at")
  user User @relation(fields:[userId],references:[id],onDelete:Cascade)
  @@index([userId, revokedAt])
  @@map("sessions")
}
`;
}
if (!routes.includes('auth.routes.js')) {
  routes = 'import authRoutes from "../modules/auth/auth.routes.js";\n'+
    patch(routes,/export\s+default\s+router\b/,m=>'router.use("/auth", authRoutes);\n'+m,'router');
}
if (!/credentials\s*:\s*true/.test(app))
  app=patch(app,/origin\s*:\s*env\.CLIENT_URL\b/,m=>'credentials: true, '+m,'CORS');
for(const [file,text] of [['prisma/schema.prisma',schema],['src/routes/index.js',routes],['src/app.js',app]])
  if(read(file)!==text) writeFileSync(file,text);
if(!/^JWT_SECRET\s*=/m.test(env)) appendFileSync('.env','\nJWT_SECRET='+randomBytes(32).toString('hex')+'\n');
if(!/^JWT_SECRET\s*=/m.test(example)) appendFileSync('.env.example','\nJWT_SECRET=\n');
console.log('Day 3 configured. Review git diff and verify .env is ignored.');
